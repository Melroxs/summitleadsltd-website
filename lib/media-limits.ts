/**
 * Limits that the guest browser can check before it starts a slow upload.
 * The Edge Function still enforces the 50 MB size limit on the server. Video
 * length can only be read in the browser, so this file is the one place that
 * says how long a guest video may be.
 */

export const MAX_VIDEO_SECONDS = 60;

const VIDEO_NAME = /\.(?:mp4|mov|webm|m4v)$/i;

export function isVideoCandidate(file: File): boolean {
  return file.type.toLowerCase().startsWith("video/") || VIDEO_NAME.test(file.name);
}

export function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = (error?: Error, seconds?: number) => {
      URL.revokeObjectURL(url);
      video.removeAttribute("src");
      if (error) reject(error);
      else resolve(seconds || 0);
    };
    const timer = setTimeout(() => finish(new Error("The video length could not be read in time.")), 15_000);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      clearTimeout(timer);
      // Some iPhone clips report Infinity until the browser seeks into them.
      if (Number.isFinite(video.duration)) finish(undefined, video.duration);
      else finish(undefined, 0);
    };
    video.onerror = () => {
      clearTimeout(timer);
      finish(new Error("The video could not be read."));
    };
    video.src = url;
  });
}
