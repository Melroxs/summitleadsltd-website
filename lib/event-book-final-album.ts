export type FinalAlbumMedia = {
  id: string;
  media_kind: string;
  object_path: string;
  file_size_bytes: number;
  created_at: string;
  contributor_name: string | null;
  album_title: string;
  signed_url: string;
};

type CentralEntry = { name: Uint8Array; crc: number; size: bigint; offset: bigint };

const encoder = new TextEncoder();
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let value = n;
    for (let k = 0; k < 8; k++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[n] = value >>> 0;
  }
  return table;
})();

function crcUpdate(crc: number, bytes: Uint8Array) {
  let value = crc;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return value >>> 0;
}
function makeBytes(length: number, fill: (view: DataView) => void) {
  const bytes = new Uint8Array(length);
  fill(new DataView(bytes.buffer));
  return bytes;
}
function safeName(value: string) {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9._ -]/g, "").replace(/[. ]+$/g, "").trim().replace(/\s+/g, "-").slice(0, 80) || "Album";
}
function extension(path: string, kind: string) {
  const ext = path.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  return ext || (kind === "video" ? "mp4" : "jpg");
}

export async function writeFinalAlbumZip(
  media: FinalAlbumMedia[],
  eventName: string,
  fileHandle: { createWritable: () => Promise<WritableStream<Uint8Array>>; getFile: () => Promise<File> },
  onProgress: (message: string) => void,
) {
  const writable = await fileHandle.createWritable();
  const writer = writable.getWriter() as WritableStreamDefaultWriter<Uint8Array>;
  let offset = 0n;
  const central: CentralEntry[] = [];
  const write = async (bytes: Uint8Array) => {
    await writer.write(bytes);
    offset += BigInt(bytes.byteLength);
  };

  async function addFile(name: string, stream: ReadableStream<Uint8Array>) {
    const nameBytes = encoder.encode(name);
    const localOffset = offset;
    const local = makeBytes(50 + nameBytes.length, (view) => {
      view.setUint32(0, 0x04034b50, true);
      view.setUint16(4, 45, true);
      view.setUint16(6, 0x0808, true);
      view.setUint16(8, 0, true);
      view.setUint16(10, 0, true);
      view.setUint16(12, 0, true);
      view.setUint32(14, 0, true);
      view.setUint32(18, 0xffffffff, true);
      view.setUint32(22, 0xffffffff, true);
      view.setUint16(26, nameBytes.length, true);
      view.setUint16(28, 20, true);
    });
    local.set(nameBytes, 30);
    const extraAt = 30 + nameBytes.length;
    const extraView = new DataView(local.buffer);
    extraView.setUint16(extraAt, 0x0001, true);
    extraView.setUint16(extraAt + 2, 16, true);
    extraView.setBigUint64(extraAt + 4, 0n, true);
    extraView.setBigUint64(extraAt + 12, 0n, true);
    await write(local);

    let crc = 0xffffffff;
    let size = 0n;
    const reader = stream.getReader();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        crc = crcUpdate(crc, value);
        size += BigInt(value.byteLength);
        await write(value);
      }
    } finally {
      reader.releaseLock();
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    await write(makeBytes(24, (view) => {
      view.setUint32(0, 0x08074b50, true);
      view.setUint32(4, crc, true);
      view.setBigUint64(8, size, true);
      view.setBigUint64(16, size, true);
    }));
    central.push({ name: nameBytes, crc, size, offset: localOffset });
  }

  try {
    const event = safeName(eventName);
    const used = new Set<string>();
    const manifest = media.map((item, index) => {
      const album = safeName(item.album_title || "Unsorted");
      const ext = extension(item.object_path, item.media_kind);
      const stamp = new Date(item.created_at).toISOString().replace(/[:.]/g, "-");
      const base = `${album}/${String(index + 1).padStart(4, "0")}-${stamp}-${item.id.slice(0, 8)}.${ext}`;
      let path = base;
      let suffix = 1;
      while (used.has(path)) path = base.replace(`.${ext}`, `-${suffix++}.${ext}`);
      used.add(path);
      return { ...item, zip_path: path, contributor_name: item.contributor_name || "Guest" };
    });
    const csvRows = [
      ["File", "Album", "Media type", "Contributor", "Uploaded at"],
      ...manifest.map((item) => [item.zip_path, item.album_title, item.media_kind, item.contributor_name, item.created_at]),
    ];
    const csv = csvRows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const slideshowItems = manifest.map((item) => ({
      path: item.zip_path,
      kind: item.media_kind,
      caption: `${item.album_title} · ${item.contributor_name}`,
    }));
    const slideshow = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${event} — Event Book slideshow</title>
<style>*{box-sizing:border-box}body{margin:0;background:#080d18;color:#fff;font:16px system-ui;display:grid;min-height:100vh;grid-template-rows:1fr auto}main{display:grid;place-items:center;padding:2vw}img,video{max-width:96vw;max-height:82vh;object-fit:contain}footer{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:1rem 2rem;background:#111a2a}button{background:#00d4ff;color:#07111c;border:0;border-radius:999px;padding:.65rem 1rem;font-weight:700;cursor:pointer}</style></head>
<body><main id="stage"></main><footer><span id="caption">Loading slideshow…</span><div><button id="prev">Previous</button> <button id="toggle">Pause</button> <button id="next">Next</button></div></footer>
<script>
const items=${JSON.stringify(slideshowItems).replace(/</g, "\\u003c")};
let i=0,playing=true,timer;
const stage=document.getElementById("stage"),caption=document.getElementById("caption"),toggle=document.getElementById("toggle");
function show(){const item=items[i];stage.replaceChildren();const el=document.createElement(item.kind==="video"?"video":"img");el.src="../"+item.path;if(item.kind==="video"){el.controls=true;el.autoplay=true;el.muted=true;el.onended=next;}stage.append(el);caption.textContent=(i+1)+" / "+items.length+" · "+item.caption;}
function next(){i=(i+1)%items.length;show();}
function prev(){i=(i+items.length-1)%items.length;show();}
function schedule(){clearInterval(timer);if(playing)timer=setInterval(()=>{if(items[i].kind!=="video")next();},6000);}
document.getElementById("next").onclick=()=>{next();schedule();};document.getElementById("prev").onclick=()=>{prev();schedule();};
toggle.onclick=()=>{playing=!playing;toggle.textContent=playing?"Pause":"Play";schedule();};show();schedule();
</script></body></html>`;
    await addFile("Event Index.csv", new Blob([csv], { type: "text/csv;charset=utf-8" }).stream() as ReadableStream<Uint8Array>);
    await addFile("Offline Slideshow/index.html", new Blob([slideshow], { type: "text/html;charset=utf-8" }).stream() as ReadableStream<Uint8Array>);
    const readme = `${eventName} — Final Digital Album

This ZIP contains moderator-approved original-quality photos and videos, organised into albums.
Open "Offline Slideshow/index.html" in a browser to view the slideshow offline.
"Event Index.csv" lists every included file, album, media type, contributor credit and upload date.

Only approved media is included.
`;
    await addFile("README.txt", new Blob([readme]).stream() as ReadableStream<Uint8Array>);

    for (let index = 0; index < manifest.length; index++) {
      onProgress(`Downloading approved media ${index + 1} of ${manifest.length}…`);
      const response = await fetch(manifest[index].signed_url);
      if (!response.ok || !response.body) throw new Error(`Could not download approved file ${index + 1} of ${manifest.length}.`);
      await addFile(manifest[index].zip_path, response.body as ReadableStream<Uint8Array>);
    }

    onProgress("Finishing ZIP64 archive…");
    const centralOffset = offset;
    for (const item of central) {
      const extraLength = 28;
      const record = makeBytes(74 + item.name.length, (view) => {
        view.setUint32(0, 0x02014b50, true);
        view.setUint16(4, 45, true);
        view.setUint16(6, 45, true);
        view.setUint16(8, 0x0808, true);
        view.setUint16(10, 0, true);
        view.setUint16(12, 0, true);
        view.setUint16(14, 0, true);
        view.setUint32(16, item.crc, true);
        view.setUint32(20, 0xffffffff, true);
        view.setUint32(24, 0xffffffff, true);
        view.setUint16(28, item.name.length, true);
        view.setUint16(30, extraLength, true);
        view.setUint16(32, 0, true);
        view.setUint16(34, 0, true);
        view.setUint16(36, 0, true);
        view.setUint32(38, 0, true);
        view.setUint32(42, 0xffffffff, true);
      });
      record.set(item.name, 46);
      const extraAt = 46 + item.name.length;
      const view = new DataView(record.buffer);
      view.setUint16(extraAt, 0x0001, true);
      view.setUint16(extraAt + 2, 24, true);
      view.setBigUint64(extraAt + 4, item.size, true);
      view.setBigUint64(extraAt + 12, item.size, true);
      view.setBigUint64(extraAt + 20, item.offset, true);
      await write(record);
    }
    const centralSize = offset - centralOffset;
    const zip64Offset = offset;
    await write(makeBytes(56, (view) => {
      view.setUint32(0, 0x06064b50, true);
      view.setBigUint64(4, 44n, true);
      view.setUint16(12, 45, true);
      view.setUint16(14, 45, true);
      view.setUint32(16, 0, true);
      view.setUint32(20, 0, true);
      view.setBigUint64(24, BigInt(central.length), true);
      view.setBigUint64(32, BigInt(central.length), true);
      view.setBigUint64(40, centralSize, true);
      view.setBigUint64(48, centralOffset, true);
    }));
    await write(makeBytes(20, (view) => {
      view.setUint32(0, 0x07064b50, true);
      view.setUint32(4, 0, true);
      view.setBigUint64(8, zip64Offset, true);
      view.setUint32(16, 1, true);
    }));
    await write(makeBytes(22, (view) => {
      view.setUint32(0, 0x06054b50, true);
      view.setUint16(4, 0, true);
      view.setUint16(6, 0, true);
      view.setUint16(8, 0xffff, true);
      view.setUint16(10, 0xffff, true);
      view.setUint32(12, 0xffffffff, true);
      view.setUint32(16, 0xffffffff, true);
      view.setUint16(20, 0, true);
    }));
    await writer.close();
    return await fileHandle.getFile();
  } catch (error) {
    try { await writer.abort(error); } catch { /* preserve original error */ }
    throw error;
  }
}
