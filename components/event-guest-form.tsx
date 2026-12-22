"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { isHeicCandidate, MAX_UPLOAD_BYTES, prepareUpload } from "../lib/heic-upload";
import { isVideoCandidate, MAX_VIDEO_SECONDS, readVideoDuration } from "../lib/media-limits";

const apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
type Album = { id: string; album_title: string; first_name?: string | null; last_name?: string | null };

// A stable per-browser id lets the server limit one guest, not the whole venue.
function deviceId() {
  try {
    const saved = localStorage.getItem("event-book-device");
    if (saved) return saved;
    const created = crypto.randomUUID();
    localStorage.setItem("event-book-device", created);
    return created;
  } catch { return ""; }
}

export function EventGuestForm({ slug, enabled }: { slug: string; enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [converting, setConverting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState("");
  const [mode, setMode] = useState<"select" | "create">("select");
  const [albumTitle, setAlbumTitle] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const loadAlbums = useCallback(async () => {
    if (!apiUrl || !publicKey) { setLoading(false); return; }
    try {
      const response = await fetch(`${apiUrl}/functions/v1/event-guest?slug=${encodeURIComponent(slug)}`, {
        headers: { apikey: publicKey }, cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Albums could not be loaded.");
      const available = (result.selectable_albums || []) as Album[];
      setAlbums(available);
      let savedId = "";
      try { savedId = localStorage.getItem(`event-book-album-choice:${slug}`) || ""; } catch { /* optional */ }
      setSelectedAlbumId(available.some(album => album.id === savedId) ? savedId : available[0]?.id || "");
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "Albums could not be loaded." });
    } finally { setLoading(false); }
  }, [slug]);

  useEffect(() => { void loadAlbums(); }, [loadAlbums]);

  async function createAlbum() {
    if (!apiUrl || !publicKey || !albumTitle.trim()) {
      setFeedback({ kind: "error", text: "Please enter a title for your new album." }); return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setFeedback({ kind: "error", text: "Please enter your first name and surname before creating the album." }); return;
    }
    setBusy(true); setFeedback(null);
    try {
      const data = new FormData();
      data.set("action", "create_album");
      data.set("album_title", albumTitle.trim());
      data.set("first_name", firstName.trim());
      data.set("last_name", lastName.trim());
      const device = deviceId();
      if (device) data.set("device_id", device);
      const response = await fetch(`${apiUrl}/functions/v1/event-guest?slug=${encodeURIComponent(slug)}`, {
        method: "POST", headers: { apikey: publicKey }, body: data,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The album could not be created.");
      const created = result.album as Album;
      setAlbums(current => [created, ...current]);
      setSelectedAlbumId(created.id);
      setMode("select");
      setAlbumTitle("");
      try { localStorage.setItem(`event-book-album-choice:${slug}`, created.id); } catch { /* optional */ }
      setFeedback({ kind: "success", text: result.message || "Album created. Your family and friends can now add to this same album from their own devices." });
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "The album could not be created." });
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!apiUrl || !publicKey) {
      setFeedback({ kind: "error", text: "The contribution form is temporarily unavailable. Please let the event organiser know." }); return;
    }
    if (!selectedAlbumId) {
      setFeedback({ kind: "error", text: "Please select an existing album or create a new one." }); return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setFeedback({ kind: "error", text: "Please enter your first name and surname." }); return;
    }
    const form = event.currentTarget;
    const chosen = form.elements.namedItem("files");
    const files = chosen instanceof HTMLInputElement ? Array.from(chosen.files || []) : [];
    const messageValue = String(new FormData(form).get("message") || "").trim();
    const maxBatchFiles = 10;
    const maxBatchBytes = 100 * 1024 * 1024;
    if (files.length > maxBatchFiles) {
      setFeedback({ kind: "error", text: `Please select no more than ${maxBatchFiles} files in one upload.` }); return;
    }
    if (files.reduce((total, file) => total + file.size, 0) > maxBatchBytes) {
      setFeedback({ kind: "error", text: "The selected files total more than 100 MB. Please split them into smaller batches." }); return;
    }
    if (!files.length && !messageValue) {
      setFeedback({ kind: "error", text: "Please select at least one photo or video, or add a message." }); return;
    }
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES && !isHeicCandidate(file)) {
        setFeedback({ kind: "error", text: `“${file.name}” is larger than 50 MB. Please choose a smaller file.` }); return;
      }
      if (isVideoCandidate(file)) {
        try {
          const seconds = await readVideoDuration(file);
          if (seconds > MAX_VIDEO_SECONDS + 0.5) {
            setFeedback({ kind: "error", text: `“${file.name}” is longer than ${MAX_VIDEO_SECONDS} seconds. Please trim it in your device's photo app.` }); return;
          }
        } catch {
          // Some phone formats hide their length. Server-side type and size checks still apply.
        }
      }
    }
    const data = new FormData(form);
    data.delete("files");
    data.set("action", "contribute");
    data.set("album_id", selectedAlbumId);
    data.set("first_name", firstName.trim());
    data.set("last_name", lastName.trim());
    const device = deviceId();
    if (device) data.set("device_id", device);
    setBusy(true); setFeedback(null);
    try {
      for (const originalFile of files) {
        let uploadFile = originalFile;
        if (isHeicCandidate(originalFile)) {
          setConverting(true);
          try {
            const prepared = await prepareUpload(originalFile);
            if (prepared.file.size > MAX_UPLOAD_BYTES) {
              throw new Error(`“${originalFile.name}” is still larger than 50 MB after conversion.`);
            }
            uploadFile = prepared.file;
          } catch (error) {
            console.error("HEIC conversion failed", error);
            throw new Error(error instanceof Error && error.message.includes("larger than 50 MB")
              ? error.message
              : `We could not convert “${originalFile.name}”. Please share it as a JPG or try a screenshot.`);
          } finally {
            setConverting(false);
          }
        }
        data.append("files", uploadFile, uploadFile.name);
      }
      const response = await fetch(`${apiUrl}/functions/v1/event-guest?slug=${encodeURIComponent(slug)}`, {
        method: "POST", headers: { apikey: publicKey }, body: data,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your contribution could not be sent. Please try again.");
      try { localStorage.setItem(`event-book-album-choice:${slug}`, selectedAlbumId); } catch { /* optional */ }
      form.reset();
      setSelectedFiles([]);
      setFirstName("");
      setLastName("");
      setFeedback({ kind: "success", text: result.message || "Your contribution has been added and sent to the organiser for review." });
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    } finally { setBusy(false); setConverting(false); }
  }

  if (!enabled) return <div className="guest-closed">Guest contributions for this event are currently closed.</div>;

  return (
    <form className="guest-form" onSubmit={submit}>
      <fieldset className="guest-identity-fields">
        <legend>Choose where your memories belong</legend>
        <p>Join an existing album or create a shared one for your household or group. Everyone can contribute to the same album from their own phone or computer.</p>
        <div className="guest-album-mode">
          <button type="button" className={mode === "select" ? "is-active" : ""} onClick={() => setMode("select")}>SELECT AN ALBUM</button>
          <button type="button" className={mode === "create" ? "is-active" : ""} onClick={() => setMode("create")}>+ CREATE NEW ALBUM</button>
        </div>
        {mode === "select" ? (
          <label><span>Existing albums</span>
            <select value={selectedAlbumId} onChange={event => {
              const id = event.target.value; setSelectedAlbumId(id);
              try { localStorage.setItem(`event-book-album-choice:${slug}`, id); } catch { /* optional */ }
            }} disabled={loading || albums.length === 0}>
              <option value="">{loading ? "Loading albums…" : albums.length ? "Choose an album" : "No albums yet — create the first one"}</option>
              {albums.map(album => <option key={album.id} value={album.id}>{album.album_title}</option>)}
            </select>
          </label>
        ) : (
          <div className="guest-create-album">
            <label><span>New album title</span><input value={albumTitle} onChange={event => setAlbumTitle(event.target.value)} maxLength={100} placeholder="e.g. The October Family" /></label>
            <button type="button" className="guest-create-album-button" onClick={createAlbum} disabled={busy || !albumTitle.trim()}>{busy ? "CREATING…" : "CREATE ALBUM"}</button>
          </div>
        )}
        <div className="guest-uploader-name">
          <label><span>Your first name</span><input name="first_name" value={firstName} onChange={event => setFirstName(event.target.value)} maxLength={60} autoComplete="given-name" placeholder="Your first name" required /></label>
          <label><span>Your surname</span><input name="last_name" value={lastName} onChange={event => setLastName(event.target.value)} maxLength={60} autoComplete="family-name" placeholder="Your surname" required /></label>
        </div>
        {selectedAlbumId ? <Link className="guest-view-album" href={`/e/${slug}/album/${selectedAlbumId}`}>VIEW SELECTED ALBUM ↗</Link> : null}
      </fieldset>
      <label><span>Your message <small>optional if you upload a photo or video</small></span><textarea name="message" maxLength={1500} rows={4} placeholder="Share a wish, a favourite moment or a few words for the hosts…" /></label>
      <label className="guest-upload"><span>Add photos and videos <small>Select up to 10 items at once · max 50 MB per file / 100 MB total · JPG, PNG, WebP, HEIC, MP4, MOV or WebM · videos up to 60 seconds · iPhone HEIC photos become JPG automatically</small></span><input name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,video/mp4,video/quicktime,video/webm" onChange={event => { const files = Array.from(event.target.files || []); setSelectedFiles(files); setFeedback(null); }} />{selectedFiles.length ? <span className="guest-selected-files" aria-live="polite">{selectedFiles.length} selected: {selectedFiles.map(file => file.name).join(" · ")}</span> : <span className="guest-selected-files-hint">You can select several photos and videos together.</span>}</label>
      <label className="guest-consent"><input name="consent_to_display" type="checkbox" value="true" required /><span>I confirm that I have permission to share this content and agree that the event organiser may review it and display it in the event memory collection.</span></label>
      {converting ? <p className="guest-feedback" role="status" aria-live="polite">Preparing your iPhone photos for upload…</p> : null}
      <button className="guest-submit" type="submit" disabled={busy || loading || !selectedAlbumId}>{busy ? (converting ? "PREPARING PHOTOS…" : `UPLOADING ${selectedFiles.length || 1} ITEM(S)…`) : selectedFiles.length ? `UPLOAD ${selectedFiles.length} SELECTED ITEM(S)` : "ADD TO SELECTED ALBUM"} <span aria-hidden="true">↗</span></button>
      {feedback ? <p className={`guest-feedback guest-feedback--${feedback.kind}`} role="status" aria-live="polite">{feedback.text}</p> : null}
      <p className="guest-note">Albums are shared collections: family members and friends can contribute from different devices. Contributions stay private until the event organiser approves them. See our <Link href="/privacy">Privacy Policy</Link> for more information.</p>
    </form>
  );
}
