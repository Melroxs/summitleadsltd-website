/**
 * iPhone photos are often saved as HEIC. Most browsers outside Safari cannot
 * show HEIC, so a guest photo would look broken after upload. We convert those
 * files to JPEG on the guest's device before they are sent to the server.
 */

export const MAX_LONG_SIDE = 2560;
export const JPEG_QUALITY = 0.9;
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const CONVERT_TIMEOUT_MS = 90_000;

const HEIC_MIME = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
  "image/heics",
]);

const HEIC_NAME = /\.(?:heic|heif)$/i;

export function isHeicCandidate(file: File): boolean {
  return HEIC_MIME.has(file.type.toLowerCase()) || HEIC_NAME.test(file.name);
}

export function fitWithin(width: number, height: number, max = MAX_LONG_SIDE) {
  const longest = Math.max(width, height);
  if (longest <= max || longest === 0) return { width, height };
  const scale = max / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function resizeToJpeg(blob: Blob, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const next = fitWithin(bitmap.width, bitmap.height);
    if (next.width === bitmap.width && next.height === bitmap.height) return blob;
    const canvas = document.createElement("canvas");
    canvas.width = next.width;
    canvas.height = next.height;
    const context = canvas.getContext("2d");
    if (!context) return blob;
    context.drawImage(bitmap, 0, 0, next.width, next.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("The photo could not be resized."))),
        "image/jpeg",
        quality,
      );
    });
  } finally {
    bitmap.close();
  }
}

/**
 * Returns a JPEG File when the input is really HEIC. Every other file is
 * returned unchanged, so JPEG, PNG, WebP and video handling stays the same.
 */
export async function prepareUpload(file: File): Promise<{ file: File; converted: boolean }> {
  if (!isHeicCandidate(file)) return { file, converted: false };

  const { heicTo, isHeic } = await import("heic-to");
  if (!(await isHeic(file))) return { file, converted: false };

  // libheif bakes the rotation into the pixels, so portrait photos stay upright.
  const jpeg = await withTimeout(
    heicTo({ blob: file, type: "image/jpeg", quality: JPEG_QUALITY }),
    CONVERT_TIMEOUT_MS,
    "This photo is taking too long to convert on this device.",
  );
  const resized = await resizeToJpeg(jpeg, JPEG_QUALITY);
  const name = `${file.name.replace(/\.[^./\\]+$/, "") || "iphone-photo"}.jpg`;
  const converted = new File([resized], name, {
    type: "image/jpeg",
    lastModified: file.lastModified,
  });
  return { file: converted, converted: true };
}
