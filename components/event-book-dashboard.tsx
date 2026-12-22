"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { createBrowserClient } from "@supabase/ssr";
import type { Session } from "@supabase/supabase-js";
import { writeFinalAlbumZip, type FinalAlbumMedia } from "@/lib/event-book-final-album";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

type EventItem = {
  id: string; slug: string; event_name: string; event_type: string; event_date: string | null;
  venue: string | null; status: "draft" | "live" | "archived"; guest_upload_enabled: boolean;
  guest_url: string; access_role: "owner" | "moderator"; counts: { pending: number; approved: number };
};
type MemoryItem = {
  id: string; contributor_name: string | null; album_title: string | null; contributor_album_id: string | null; message: string | null; media_kind: string;
  media_url: string | null; moderation_status: "pending" | "approved" | "rejected";
};
type AlbumItem = { id: string; album_title: string; first_name: string; last_name: string };
type AdminEvent = { id: string; event_name: string; slug: string; event_type: string; status: string; package_code: string; asset_limit: number; photo_limit: number; video_limit: number; storage_limit_bytes: number; hosting_days: number };
type ModeratorAssignment = { id: string; event_id: string; moderator_email: string; active: boolean; created_at: string; event: { id: string; event_name: string; slug: string } | null };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function EventBookDashboard() {
  const client = useMemo(() => url && key ? createBrowserClient(url, key) : null, []);
  const sessionRef = useRef<Session | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [hasMoreMemories, setHasMoreMemories] = useState(false);
  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [albumAssignments, setAlbumAssignments] = useState<Record<string, string>>({});
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [creatingAlbumFor, setCreatingAlbumFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEvents, setAdminEvents] = useState<AdminEvent[]>([]);
  const [moderatorAssignments, setModeratorAssignments] = useState<ModeratorAssignment[]>([]);
  const [newModeratorEmail, setNewModeratorEmail] = useState("");
  const [selectedModeratorEvent, setSelectedModeratorEvent] = useState("");
  const [selectedPackageCode, setSelectedPackageCode] = useState("essential");
  const [customAssetLimit, setCustomAssetLimit] = useState(3000);
  const [customPhotoLimit, setCustomPhotoLimit] = useState(2700);
  const [customVideoLimit, setCustomVideoLimit] = useState(300);
  const [customStorageGb, setCustomStorageGb] = useState(50);
  const [customHostingDays, setCustomHostingDays] = useState(180);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveProgress, setArchiveProgress] = useState("");
  const [finalAlbumUrl, setFinalAlbumUrl] = useState("");
  const selectedModeratorEventRef = useRef("");

  const api = useCallback(async (path: string, body?: Record<string, unknown>) => {
    const active = sessionRef.current;
    if (!active || !url || !key) throw new Error("Please sign in again.");
    const response = await fetch(`${url}/functions/v1/event-admin${path}`, {
      method: body ? "POST" : "GET",
      headers: { apikey: key, Authorization: `Bearer ${active.access_token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "The request could not be completed.");
    return result;
  }, []);

  const refreshEvents = useCallback(async () => {
    try {
      const result = await api("?action=list");
      setEvents(result.events || []);
      setIsAdmin(Boolean(result.is_admin));
      if (result.is_admin) {
        const [eventResult, assignmentResult] = await Promise.all([
          api("?action=admin_events"),
          api("?action=admin_assignments"),
        ]);
        setAdminEvents(eventResult.events || []);
        setModeratorAssignments(assignmentResult.assignments || []);
        if (!selectedModeratorEventRef.current && eventResult.events?.length) {
          selectedModeratorEventRef.current = eventResult.events[0].id;
          setSelectedModeratorEvent(eventResult.events[0].id);
          setSelectedPackageCode(eventResult.events[0].package_code || "essential");
        }
      } else {
        setAdminEvents([]);
        setModeratorAssignments([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events.");
    }
  }, [api]);

  useEffect(() => {
    if (!client) {
      setChecking(false);
      setError("The organiser portal is not configured. Please contact Summit Leads.");
      return;
    }
    let active = true;
    const authError = new URLSearchParams(window.location.search).get("auth_error");
    if (authError === "expired") setError("This sign-in link has expired or has already been used. Please request a fresh link below.");
    else if (authError === "invalid") setError("We could not verify that sign-in link. Please request a fresh one below.");
    client.auth.getSession().then(({ data }) => {
      if (!active) return;
      sessionRef.current = data.session;
      setSession(data.session);
      setChecking(false);
      if (data.session) void refreshEvents();
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      sessionRef.current = next;
      setSession(next);
      if (next) {
        setError("");
        void refreshEvents();
      } else {
        setEvents([]);
        setSelected(null);
        setMemories([]);
        setHasMoreMemories(false);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [client, refreshEvents]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: authError } = await client.auth.signInWithOtp({
        email: email.trim(),
        // New accounts are created by Summit Leads only. A stranger who enters an
        // unknown email gets the same "check your inbox" message but no link.
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/event-book/dashboard")}` },
      });
      if (authError) setError(authError.message);
      else setSent(true);
    } catch (err) {
      // Supabase network failures can reject the request instead of returning
      // an AuthError. Catch them so the form does not stay stuck in SENDING.
      setError(err instanceof Error ? err.message : "Could not reach the sign-in service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function assignModerator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const moderatorEmail = newModeratorEmail.trim().toLowerCase();
    if (!moderatorEmail || !selectedModeratorEvent) { setError("Enter a moderator email and choose an event."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api("", { action: "assign_moderator", event_id: selectedModeratorEvent, moderator_email: moderatorEmail });
      setNewModeratorEmail("");
      await refreshEvents();
      setNotice(result.invitation_message || (result.invitation_sent === false
        ? "Moderator access was assigned, but the invitation email did not send. Check Supabase Auth email configuration."
        : `Moderator access assigned to ${moderatorEmail} for the selected event.`));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not assign moderator access."); }
    finally { setBusy(false); }
  }

  async function assignPackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedModeratorEvent) { setError("Choose an event first."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      await api("", { action: "set_package", event_id: selectedModeratorEvent, package_code: selectedPackageCode, asset_limit: customAssetLimit, photo_limit: customPhotoLimit, video_limit: customVideoLimit, storage_gb: customStorageGb, hosting_days: customHostingDays });
      await refreshEvents();
      setNotice("The event package, upload allowances, storage limit and hosting period have been updated.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update the event package."); }
    finally { setBusy(false); }
  }

  async function revokeModerator(assignment: ModeratorAssignment) {
    if (!window.confirm(`Revoke ${assignment.moderator_email}'s access to ${assignment.event?.event_name || "this event"}?`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await api("", { action: "revoke_moderator", assignment_id: assignment.id });
      await refreshEvents();
      setNotice("Moderator access has been revoked.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not revoke moderator access."); }
    finally { setBusy(false); }
  }

  async function updateEvent(item: EventItem, values: Record<string, unknown>) {
    setBusy(true); setError("");
    try {
      await api("", { action: "update", event_id: item.id, ...values });
      await refreshEvents();
      setNotice("Event settings updated.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update event."); }
    finally { setBusy(false); }
  }

  async function deleteEvent(item: EventItem) {
    const confirmed = window.confirm(
      `Permanently delete "${item.event_name}"? This also deletes every guest photo, video and message collected for this event. This cannot be undone.`,
    );
    if (!confirmed) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await api("", { action: "delete", event_id: item.id });
      if (selected?.id === item.id) { setSelected(null); setMemories([]); }
      await refreshEvents();
      setNotice(`"${item.event_name}" and its collected memories have been permanently deleted.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete this event."); }
    finally { setBusy(false); }
  }

  async function review(item: EventItem) {
    setSelected(item); setMemories([]); setBusy(true); setError("");
    try {
      const result = await api(`?action=memories&event_id=${encodeURIComponent(item.id)}&status=all&offset=0`);
      const loaded = (result.memories || []) as MemoryItem[];
      const loadedAlbums = (result.albums || []) as AlbumItem[];
      setMemories(loaded);
      setHasMoreMemories(Boolean(result.has_more));
      setAlbums(loadedAlbums);
      setAlbumAssignments(Object.fromEntries(loaded.map(memory => [memory.id, memory.contributor_album_id || loadedAlbums[0]?.id || ""])));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load submissions."); }
    finally { setBusy(false); }
  }

  async function loadMoreMemories() {
    if (!selected || busy || !hasMoreMemories) return;
    setBusy(true); setError("");
    try {
      const result = await api(`?action=memories&event_id=${encodeURIComponent(selected.id)}&status=all&offset=${memories.length}`);
      const next = (result.memories || []) as MemoryItem[];
      setMemories(current => [...current, ...next]);
      setHasMoreMemories(Boolean(result.has_more));
      setAlbumAssignments(current => ({
        ...current,
        ...Object.fromEntries(next.map(memory => [memory.id, memory.contributor_album_id || albums[0]?.id || ""])),
      }));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load more submissions."); }
    finally { setBusy(false); }
  }

  async function createModeratorAlbum(memory: MemoryItem) {
    if (!selected || !newAlbumTitle.trim()) return;
    setBusy(true); setError("");
    try {
      const result = await api("", { action: "create_album", event_id: selected.id, album_title: newAlbumTitle.trim() });
      const created = result.album as AlbumItem;
      setAlbums(current => [...current, created]);
      setAlbumAssignments(current => ({ ...current, [memory.id]: created.id }));
      setNewAlbumTitle("");
      setCreatingAlbumFor(null);
      setNotice(`Created "${created.album_title}" and selected it for this contribution.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create album."); }
    finally { setBusy(false); }
  }

  async function moveMemory(memory: MemoryItem) {
    const albumId = albumAssignments[memory.id];
    if (!albumId) { setError("Choose an album first."); return; }
    setBusy(true); setError("");
    try {
      await api("", { action: "move_memory", memory_id: memory.id, album_id: albumId });
      const album = albums.find(item => item.id === albumId);
      setMemories(current => current.map(item => item.id === memory.id ? { ...item, contributor_album_id: albumId, album_title: album?.album_title || null } : item));
      setNotice("Contribution moved to the selected album.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not move contribution."); }
    finally { setBusy(false); }
  }

  async function moderate(memory: MemoryItem, status: "approved" | "rejected") {
    if (!selected) return;
    const albumId = albumAssignments[memory.id];
    if (!albumId) { setError("Choose an album before approving or rejecting this contribution."); return; }
    setBusy(true); setError("");
    try {
      await api("", { action: "moderate", memory_id: memory.id, moderation_status: status, album_id: albumId });
      setMemories(current => current.map(item => item.id === memory.id ? { ...item, moderation_status: status } : item));
      await refreshEvents();
      setNotice(status === "approved" ? "Approved and filed in the selected album." : "Submission rejected. The file is kept, so you can restore it if this was a mistake.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update submission."); }
    finally { setBusy(false); }
  }

  async function restoreMemory(memory: MemoryItem) {
    const albumId = albumAssignments[memory.id] || memory.contributor_album_id;
    if (!albumId) { setError("Choose an album before restoring this contribution."); return; }
    setBusy(true); setError("");
    try {
      await api("", { action: "restore", memory_id: memory.id, album_id: albumId });
      setMemories(current => current.map(item => item.id === memory.id ? { ...item, moderation_status: "pending" } : item));
      await refreshEvents();
      setNotice("Submission restored and back in the review queue.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not restore submission."); }
    finally { setBusy(false); }
  }

  async function retrieveFinalAlbumLink() {
    if (!selected) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api("", { action: "final_album_refresh_link", event_id: selected.id });
      setFinalAlbumUrl(result.download_url);
      setNotice(`Your active final album link has been refreshed. It expires on ${new Date(result.expires_at).toLocaleDateString()}.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not retrieve the final album link."); }
    finally { setBusy(false); }
  }

  async function generateFinalAlbum() {
    if (!selected || archiveBusy) return;
    const browserWithFilePicker = window as Window & {
      showSaveFilePicker?: (options: {
        suggestedName: string;
        types: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<{ createWritable: () => Promise<WritableStream<Uint8Array>>; getFile: () => Promise<File> }>;
    };
    const picker = browserWithFilePicker.showSaveFilePicker;
    if (!picker) { setError("Final ZIP generation requires desktop Chrome or Edge with file-save access enabled."); return; }
    setArchiveBusy(true); setError(""); setNotice(""); setFinalAlbumUrl("");
    try {
      // Open the save picker immediately inside the click gesture; browsers
      // can discard transient user activation after an awaited network call.
      const handlePromise = picker({
        suggestedName: `${selected.event_name.replace(/[^a-z0-9 -]/gi, "").trim().replace(/\s+/g, "-") || "Event"}-final-digital-album.zip`,
        types: [{ description: "ZIP archive", accept: { "application/zip": [".zip"] } }],
      });
      const handle = await handlePromise;
      setArchiveProgress("Checking moderation and preparing approved media…");
      const prepared = await api(`?action=final_album_items&event_id=${encodeURIComponent(selected.id)}`);
      const media = prepared.media as FinalAlbumMedia[];
      if (!media.length) throw new Error("There are no approved photo or video files to package yet.");
      setArchiveProgress("Creating the ZIP64 album on your computer…");
      const archiveFile = await writeFinalAlbumZip(media, selected.event_name, handle, setArchiveProgress);
      if (!archiveFile.size) throw new Error("The ZIP file is empty.");
      setArchiveProgress("Preparing secure archive upload…");
      const upload = await api("", { action: "final_album_start", event_id: selected.id });
      const projectRef = new URL(url!).hostname.split(".")[0];
      const endpoint = `https://${projectRef}.storage.supabase.co/storage/v1/upload/resumable`;
      const encodeMeta = (value: string) => btoa(unescape(encodeURIComponent(value)));
      const metadata = [
        ["bucketName", "event-final-albums"],
        ["objectName", upload.object_path],
        ["contentType", "application/zip"],
        ["cacheControl", "3600"],
      ].map(([name, value]) => `${name} ${encodeMeta(value)}`).join(",");
      const headers = {
        "Tus-Resumable": "1.0.0",
        "Upload-Length": String(archiveFile.size),
        "Upload-Metadata": metadata,
        "x-signature": upload.upload_token,
        "apikey": key!,
        "Authorization": `Bearer ${sessionRef.current?.access_token}`,
      };
      const created = await fetch(endpoint, { method: "POST", headers });
      if (created.status !== 201) throw new Error(`Could not start the resumable archive upload (HTTP ${created.status}).`);
      const location = created.headers.get("Location");
      if (!location) throw new Error("Storage did not return a resumable upload location.");
      const uploadUrl = new URL(location, endpoint).toString();
      let offset = 0;
      while (offset < archiveFile.size) {
        const chunk = archiveFile.slice(offset, Math.min(offset + 6 * 1024 * 1024, archiveFile.size));
        setArchiveProgress(`Uploading final ZIP: ${Math.round(offset / archiveFile.size * 100)}%…`);
        const patch = await fetch(uploadUrl, {
          method: "PATCH",
          headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Offset": String(offset),
            "Content-Type": "application/offset+octet-stream",
            "x-signature": upload.upload_token,
            "apikey": key!,
            "Authorization": `Bearer ${sessionRef.current?.access_token}`,
          },
          body: chunk,
        });
        if (patch.status !== 204) throw new Error(`Archive upload paused at ${Math.round(offset / archiveFile.size * 100)}% (HTTP ${patch.status}). The approved files are safe; retry final album generation.`);
        offset = Number(patch.headers.get("Upload-Offset") || offset + chunk.size);
      }
      setArchiveProgress("Creating your 30-day private download link…");
      const downloadToken = crypto.randomUUID();
      const completed = await api("", {
        action: "final_album_complete",
        event_id: selected.id,
        object_path: upload.object_path,
        download_token: downloadToken,
        asset_count: media.length,
      });
      setFinalAlbumUrl(completed.download_url);
      setArchiveProgress("");
      setNotice(`Final digital album created with ${media.length} approved assets. The private download link expires in 30 days.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the final digital album.");
      setArchiveProgress("");
    } finally {
      setArchiveBusy(false);
    }
  }

  async function copyLink(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("Guest link copied."); }
    catch { setNotice(value); }
  }

  return <div className="site-shell">
    <SiteHeader />
    <main className="event-dashboard-page">
      <div className="event-dashboard-inner">
        <span className="event-dashboard-eyebrow">THE EVENT BOOK / MODERATOR PORTAL</span>
        <h1>Your events.<br /><em>Your memories.</em></h1>
        <p className="event-dashboard-intro">Summit Leads assigns moderators to specific events. Use this portal to review guest contributions, organise approved memories into albums and download media for the event you are assigned to.</p>
        {error ? <div className="event-dashboard-alert event-dashboard-error" role="alert">{error}</div> : null}
        {notice ? <div className="event-dashboard-alert" role="status">{notice}</div> : null}
        {checking ? <div className="event-dashboard-panel">Checking your secure session…</div> : null}
        {!checking && !session ? <section className="event-dashboard-panel event-login-panel">
          <span className="event-dashboard-eyebrow">SECURE MODERATOR ACCESS</span>
          <h2>Sign in with your <em>email.</em></h2>
          {sent ? <div className="event-login-sent"><h3>Check your inbox.</h3><p>If <strong>{email}</strong> is a moderator account, a one-time sign-in link is on its way. Open it on this device to continue.</p><button type="button" onClick={() => setSent(false)}>USE A DIFFERENT EMAIL</button></div> :
            <form className="event-dashboard-form" onSubmit={signIn}>
              <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" /></label>
              <button className="event-dashboard-button" type="submit" disabled={busy}>{busy ? "SENDING…" : "EMAIL ME A SIGN-IN LINK"} <span>↗</span></button>
            </form>}
          <p className="event-dashboard-note">No password to remember. Access is limited to moderator emails that Summit Leads has set up.</p>
        </section> : null}
        {!checking && session ? <>
          <div className="event-dashboard-toolbar"><span>Signed in as <strong>{session.user.email}</strong></span><button type="button" onClick={() => client?.auth.signOut()}>SIGN OUT ↗</button></div>
          <div className="event-dashboard-columns">
            <section className="event-dashboard-panel">
              <span className="event-dashboard-eyebrow">BESPOKE EVENT BOOKS</span><h2>Built for <em>one event.</em></h2>
              <p className="event-dashboard-note">Summit Leads assigns your access to specific event pages. You can review and organise contributions only for the events assigned to your email address.</p>
              <p className="event-dashboard-note">Use the review panel to approve or reject submissions, create albums, move memories and download media. Event publishing, page configuration and moderator assignments remain managed by Summit Leads.</p>
            </section>
            <section>
              <div className="event-dashboard-list-heading"><div><span className="event-dashboard-eyebrow">YOUR COLLECTIONS</span><h2>Event <em>dashboard.</em></h2></div><span>{events.length} EVENTS</span></div>
              {events.length ? <div className="event-dashboard-list">{events.map(item => <article className="event-dashboard-card" key={item.id}>
                <div className="event-card-top"><span className={`event-status event-status-${item.status}`}>{item.status}</span><span>{item.event_type}</span><span>{item.access_role === "moderator" ? "MODERATOR ACCESS" : "OWNER ACCESS"}</span></div>
                <h3>{item.event_name}</h3><p>{[item.event_date, item.venue].filter(Boolean).join(" · ") || "Date and venue not set"}</p>
                <div className="event-card-stats"><span><b>{item.counts.pending}</b> awaiting review</span><span><b>{item.counts.approved}</b> approved</span></div>
                {item.status === "live" ? <div className="event-qr"><Image src={`https://api.qrserver.com/v1/create-qr-code/?size=112x112&margin=8&data=${encodeURIComponent(item.guest_url)}`} alt={`QR code for ${item.event_name}`} width={112} height={112} unoptimized /><div><span className="event-dashboard-eyebrow">GUEST LINK</span><a href={item.guest_url} target="_blank" rel="noopener noreferrer">{item.guest_url.replace("https://","")}</a><button type="button" onClick={() => void copyLink(item.guest_url)}>COPY LINK ↗</button></div></div> : <p className="event-draft-hint">Publish to activate the guest page and QR code.</p>}
                <div className="event-card-actions">
                  {item.access_role === "owner" ? <button type="button" disabled={busy} onClick={() => void updateEvent(item,{status:item.status === "live" ? "draft" : "live"})}>{item.status === "live" ? "UNPUBLISH" : "PUBLISH EVENT"}</button> : null}
                  <button type="button" disabled={busy} onClick={() => void review(item)}>REVIEW ({item.counts.pending})</button>
                  {item.access_role === "owner" ? <button type="button" className="event-delete-button" disabled={busy} onClick={() => void deleteEvent(item)}>DELETE EVENT</button> : null}
                  {item.access_role === "owner" && item.status === "live" ? <button type="button" disabled={busy} onClick={() => void updateEvent(item,{guest_upload_enabled:!item.guest_upload_enabled})}>{item.guest_upload_enabled ? "PAUSE UPLOADS" : "OPEN UPLOADS"}</button> : null}
                </div>
              </article>)}</div> : <div className="event-dashboard-empty">No events are linked to this account yet. Contact Summit Leads to have your Event Book set up.</div>}
            </section>
          </div>
          {isAdmin ? <section className="event-dashboard-panel event-review-panel event-moderator-admin-panel">
            <div className="event-review-heading"><div><span className="event-dashboard-eyebrow">SUMMIT LEADS / INTERNAL ADMIN</span><h2>Moderator <em>access.</em></h2></div><span>ADMIN ONLY</span></div>
            <p className="event-dashboard-note">Authorize a moderator email for one specific Event Book page. Access is checked by the backend on each request. Use revoke to disable an assignment without deleting its record.</p>
            <form className="event-dashboard-form" onSubmit={assignModerator}>
              <label>Moderator email<input type="email" value={newModeratorEmail} onChange={event => setNewModeratorEmail(event.target.value)} required autoComplete="off" placeholder="moderator@example.com" /></label>
              <label>Event landing page<select value={selectedModeratorEvent} onChange={event => { selectedModeratorEventRef.current = event.target.value; setSelectedModeratorEvent(event.target.value); setSelectedPackageCode(adminEvents.find(item => item.id === event.target.value)?.package_code || "essential"); }} required>
                {adminEvents.map(item => <option key={item.id} value={item.id}>{item.event_name} · {item.status}</option>)}
              </select></label>
              <button className="event-dashboard-button" type="submit" disabled={busy || !selectedModeratorEvent}>{busy ? "SAVING…" : "ASSIGN MODERATOR ACCESS"} <span>↗</span></button>
            </form>
            <div className="event-dashboard-subsection">
              <span className="event-dashboard-eyebrow">PACKAGE & UPLOAD ALLOWANCES</span>
              <p className="event-dashboard-note">Assign the purchased package to an event. The backend enforces its photo, video, total asset and storage limits, and calculates page expiry from the event date.</p>
              <form className="event-dashboard-form" onSubmit={assignPackage}>
                <label>Event<select value={selectedModeratorEvent} onChange={event => { selectedModeratorEventRef.current = event.target.value; setSelectedModeratorEvent(event.target.value); }} required>
                  {adminEvents.map(item => <option key={item.id} value={item.id}>{item.event_name} · {item.package_code || "essential"}</option>)}
                </select></label>
                <label>Package<select value={selectedPackageCode} onChange={event => setSelectedPackageCode(event.target.value)}>
                  <option value="essential">Essential Memories · 100 assets · 2 GB · 30 days</option>
                  <option value="celebration">Celebration Experience · 500 assets · 10 GB · 90 days</option>
                  <option value="premium">Premium Event Experience · 1,500 assets · 25 GB · 180 days</option>
                  <option value="schools_corporate">Schools &amp; Corporate · custom from 3,000 assets · 50 GB</option>
                </select></label>
                {selectedPackageCode === "schools_corporate" ? <div className="event-dashboard-form">
                  <label>Total assets (minimum 3,000)<input type="number" min={3000} step={1} value={customAssetLimit} onChange={event => setCustomAssetLimit(Number(event.target.value))} /></label>
                  <label>Photo allowance<input type="number" min={0} step={1} value={customPhotoLimit} onChange={event => setCustomPhotoLimit(Number(event.target.value))} /></label>
                  <label>Video allowance<input type="number" min={0} step={1} value={customVideoLimit} onChange={event => setCustomVideoLimit(Number(event.target.value))} /></label>
                  <label>Storage in GB (minimum 50)<input type="number" min={50} step={1} value={customStorageGb} onChange={event => setCustomStorageGb(Number(event.target.value))} /></label>
                  <label>Hosting period in days<input type="number" min={1} step={1} value={customHostingDays} onChange={event => setCustomHostingDays(Number(event.target.value))} /></label>
                </div> : null}
                <button className="event-dashboard-button" type="submit" disabled={busy || !selectedModeratorEvent}>{busy ? "SAVING…" : "APPLY EVENT PACKAGE"} <span>↗</span></button>
              </form>
            </div>
            <div className="event-dashboard-list" style={{marginTop:24}}>
              {moderatorAssignments.length ? moderatorAssignments.map(assignment => <article className="event-dashboard-card" key={assignment.id}>
                <div className="event-card-top"><span>{assignment.active ? "ACTIVE ACCESS" : "REVOKED"}</span><span>{assignment.event?.slug || "Event unavailable"}</span></div>
                <h3>{assignment.moderator_email}</h3><p>{assignment.event?.event_name || assignment.event_id}</p>
                {assignment.active ? <div className="event-card-actions"><button type="button" disabled={busy} onClick={() => void revokeModerator(assignment)}>REVOKE ACCESS</button></div> : null}
              </article>) : <div className="event-dashboard-empty">No moderator assignments have been created yet.</div>}
            </div>
          </section> : null}
          {selected ? <section className="event-dashboard-panel event-review-panel">
            <div className="event-review-heading"><div><span className="event-dashboard-eyebrow">MODERATION & ALBUM MANAGEMENT</span><h2>{selected.event_name} <em>submissions.</em></h2></div><button type="button" onClick={() => {setSelected(null);setMemories([]);}}>CLOSE ×</button></div>
            <div className="event-dashboard-subsection">
              <span className="event-dashboard-eyebrow">FINAL DIGITAL ALBUM</span>
              <p className="event-dashboard-note">After every submission has been reviewed, create one ZIP containing approved original-quality photos and videos sorted into albums, an event index, contributor credits where available and an offline slideshow. The secure download link expires after 30 days.</p>
              <button type="button" className="event-dashboard-button" disabled={busy || archiveBusy} onClick={() => void retrieveFinalAlbumLink()}>RETRIEVE ACTIVE DOWNLOAD LINK <span>↗</span></button>
              <button type="button" className="event-dashboard-button" disabled={busy || archiveBusy} onClick={() => void generateFinalAlbum()}>{archiveBusy ? "GENERATING FINAL ALBUM…" : "GENERATE FINAL DIGITAL ALBUM"} <span>↗</span></button>
              {archiveProgress ? <p className="event-dashboard-note" role="status">{archiveProgress}</p> : null}
              {finalAlbumUrl ? <p className="event-dashboard-note">Final album ready: <a href={finalAlbumUrl} target="_blank" rel="noopener noreferrer">Open 30-day download link ↗</a> · <button type="button" onClick={() => void copyLink(finalAlbumUrl)}>COPY LINK</button></p> : null}
            </div>
            {busy && !memories.length ? <p>Loading…</p> : memories.length ? <><div className="event-review-grid">{memories.map(memory => <article className={`event-review-card${memory.moderation_status === "rejected" ? " is-rejected" : ""}`} key={memory.id}>
              {memory.media_url && memory.media_kind === "photo" ? <Image src={memory.media_url} alt="Guest submission" width={1200} height={900} unoptimized sizes="(max-width: 760px) 100vw, 33vw" /> : null}
              {memory.media_url && memory.media_kind === "video" ? <video src={memory.media_url} controls playsInline /> : null}
              {memory.message ? <p>{memory.message}</p> : null}<small>FROM {memory.contributor_name || "A GUEST"}</small><small>STATUS · {memory.moderation_status.toUpperCase()}</small>
              <label className="moderator-album-field"><span>FILE THIS CONTRIBUTION IN</span>
                <select value={albumAssignments[memory.id] || ""} onChange={event => setAlbumAssignments(current => ({ ...current, [memory.id]: event.target.value }))}>
                  <option value="">Choose an album</option>
                  {albums.map(album => <option key={album.id} value={album.id}>{album.album_title}</option>)}
                </select>
              </label>
              {creatingAlbumFor === memory.id ? <div className="moderator-create-album"><input value={newAlbumTitle} onChange={event => setNewAlbumTitle(event.target.value)} maxLength={100} placeholder="New album title" /><button type="button" disabled={busy || !newAlbumTitle.trim()} onClick={() => void createModeratorAlbum(memory)}>CREATE</button></div> : <button type="button" className="moderator-new-album" disabled={busy} onClick={() => {setCreatingAlbumFor(memory.id);setNewAlbumTitle("");}}>+ CREATE NEW ALBUM</button>}
              <div>{memory.moderation_status === "pending" ? <><button type="button" disabled={busy || !albumAssignments[memory.id]} onClick={() => void moderate(memory,"approved")}>APPROVE & FILE</button><button type="button" disabled={busy || !albumAssignments[memory.id]} onClick={() => void moderate(memory,"rejected")}>REJECT</button></> : memory.moderation_status === "rejected" ? <button type="button" disabled={busy} onClick={() => void restoreMemory(memory)}>RESTORE FOR REVIEW</button> : <button type="button" disabled={busy || !albumAssignments[memory.id] || albumAssignments[memory.id] === memory.contributor_album_id} onClick={() => void moveMemory(memory)}>MOVE TO SELECTED ALBUM</button>}</div>
              {memory.media_url ? <a className="moderator-download" href={memory.media_url} target="_blank" rel="noopener noreferrer" download>DOWNLOAD MEDIA ↗</a> : null}
            </article>)}</div>{hasMoreMemories ? <div className="event-review-load-more"><button type="button" disabled={busy} onClick={() => void loadMoreMemories()}>{busy ? "LOADING…" : `LOAD MORE · ${memories.length} SHOWN`}</button></div> : null}</> : <div className="event-dashboard-empty">No pending submissions. You are all caught up.</div>}
          </section> : null}
        </> : null}
      </div>
    </main>
    <SiteFooter />
  </div>;
}
