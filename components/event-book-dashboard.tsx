"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import type { Session } from "@supabase/supabase-js";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventThemeStudio } from "@/components/event-theme-studio";
import { DEFAULT_EVENT_THEME, type EventTheme } from "@/lib/event-themes";

type EventItem = {
  id: string; slug: string; event_name: string; event_type: string; event_date: string | null;
  venue: string | null; status: "draft" | "live" | "archived"; guest_upload_enabled: boolean;
  guest_url: string; theme_config: EventTheme; counts: { pending: number; approved: number };
};
type MemoryItem = {
  id: string; contributor_name: string | null; album_title: string | null; contributor_album_id: string | null; message: string | null; media_kind: string;
  media_url: string | null; moderation_status: "pending" | "approved";
};
type AlbumItem = { id: string; album_title: string; first_name: string; last_name: string };
};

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
  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [albumAssignments, setAlbumAssignments] = useState<Record<string, string>>({});
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [creatingAlbumFor, setCreatingAlbumFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [eventTheme, setEventTheme] = useState<EventTheme>(DEFAULT_EVENT_THEME);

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
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [client, refreshEvents]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true); setError(""); setNotice("");
    const { error: authError } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/event-book/dashboard` },
    });
    setBusy(false);
    if (authError) setError(authError.message);
    else setSent(true);
  }

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setNotice("");
    try {
      await api("", {
        action: "create",
        event_name: data.get("event_name"),
        event_type: data.get("event_type"),
        event_date: data.get("event_date") || null,
        venue: data.get("venue"),
        welcome_message: data.get("welcome_message"),
        theme_config: eventTheme,
      });
      form.reset();
      setNotice("Event created as a draft. Publish it when you are ready to invite guests.");
      await refreshEvents();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create event."); }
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
      const result = await api(`?action=memories&event_id=${encodeURIComponent(item.id)}&status=all`);
      const loaded = (result.memories || []) as MemoryItem[];
      const loadedAlbums = (result.albums || []) as AlbumItem[];
      setMemories(loaded);
      setAlbums(loadedAlbums);
      setAlbumAssignments(Object.fromEntries(loaded.map(memory => [memory.id, memory.contributor_album_id || loadedAlbums[0]?.id || ""])));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load submissions."); }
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
      setMemories(current => current.filter(item => item.id !== memory.id));
      await refreshEvents();
      setNotice(status === "approved" ? "Approved and filed in the selected album." : "Submission rejected and its uploaded file removed.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update submission."); }
    finally { setBusy(false); }
  }

  async function copyLink(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("Guest link copied."); }
    catch { setNotice(value); }
  }

  return <div className="site-shell">
    <SiteHeader />
    <main className="event-dashboard-page">
      <div className="event-dashboard-inner">
        <span className="event-dashboard-eyebrow">THE EVENT BOOK / ORGANISER PORTAL</span>
        <h1>Your events.<br /><em>Your memories.</em></h1>
        <p className="event-dashboard-intro">Create an event, share its QR code and guest link, then approve every contribution before it appears in the collection.</p>
        {error ? <div className="event-dashboard-alert event-dashboard-error" role="alert">{error}</div> : null}
        {notice ? <div className="event-dashboard-alert" role="status">{notice}</div> : null}
        {checking ? <div className="event-dashboard-panel">Checking your secure session…</div> : null}
        {!checking && !session ? <section className="event-dashboard-panel event-login-panel">
          <span className="event-dashboard-eyebrow">SECURE ORGANISER ACCESS</span>
          <h2>Sign in with your <em>email.</em></h2>
          {sent ? <div className="event-login-sent"><h3>Check your inbox.</h3><p>A one-time sign-in link has been sent to <strong>{email}</strong>. Open it on this device to continue.</p><button type="button" onClick={() => setSent(false)}>USE A DIFFERENT EMAIL</button></div> :
            <form className="event-dashboard-form" onSubmit={signIn}>
              <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" /></label>
              <button className="event-dashboard-button" type="submit" disabled={busy}>{busy ? "SENDING…" : "EMAIL ME A SIGN-IN LINK"} <span>↗</span></button>
            </form>}
          <p className="event-dashboard-note">No password to remember. We send a secure one-time link to your email.</p>
        </section> : null}
        {!checking && session ? <>
          <div className="event-dashboard-toolbar"><span>Signed in as <strong>{session.user.email}</strong></span><button type="button" onClick={() => client?.auth.signOut()}>SIGN OUT ↗</button></div>
          <div className="event-dashboard-columns">
            <section className="event-dashboard-panel">
              <span className="event-dashboard-eyebrow">START A NEW COLLECTION</span><h2>Create an <em>event.</em></h2>
              <form className="event-dashboard-form" onSubmit={createEvent}>
                <label>Event name<input name="event_name" required minLength={2} maxLength={120} placeholder="e.g. Bradley's Confirmation" /></label>
                <label>Event type<select name="event_type" defaultValue="Wedding"><option>Wedding</option><option>Matric Dance</option><option>Birthday</option><option>Confirmation</option><option>Graduation</option><option>Anniversary</option><option>Corporate Event</option><option>Other Celebration</option></select></label>
                <label>Event date<input name="event_date" type="date" /></label>
                <label>Venue<input name="venue" maxLength={180} placeholder="Venue or location (optional)" /></label>
                <label>Welcome message<textarea name="welcome_message" rows={3} maxLength={1200} placeholder="A short welcome for your guests (optional)" /></label>
                <EventThemeStudio value={eventTheme} onChange={setEventTheme} />
                <button className="event-dashboard-button" type="submit" disabled={busy}>{busy ? "CREATING…" : "CREATE EVENT"} <span>↗</span></button>
              </form>
            </section>
            <section>
              <div className="event-dashboard-list-heading"><div><span className="event-dashboard-eyebrow">YOUR COLLECTIONS</span><h2>Event <em>dashboard.</em></h2></div><span>{events.length} EVENTS</span></div>
              {events.length ? <div className="event-dashboard-list">{events.map(item => <article className="event-dashboard-card" key={item.id}>
                <div className="event-card-top"><span className={`event-status event-status-${item.status}`}>{item.status}</span><span>{item.event_type}</span></div>
                <h3>{item.event_name}</h3><p>{[item.event_date, item.venue].filter(Boolean).join(" · ") || "Date and venue not set"}</p><p className="event-card-theme">THEME · {item.theme_config?.name || "Midnight Gold"}</p>
                <div className="event-card-stats"><span><b>{item.counts.pending}</b> awaiting review</span><span><b>{item.counts.approved}</b> approved</span></div>
                {item.status === "live" ? <div className="event-qr"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=112x112&margin=8&data=${encodeURIComponent(item.guest_url)}`} alt={`QR code for ${item.event_name}`} /><div><span className="event-dashboard-eyebrow">GUEST LINK</span><a href={item.guest_url} target="_blank" rel="noopener noreferrer">{item.guest_url.replace("https://","")}</a><button type="button" onClick={() => void copyLink(item.guest_url)}>COPY LINK ↗</button></div></div> : <p className="event-draft-hint">Publish to activate the guest page and QR code.</p>}
                <div className="event-card-actions">
                  <button type="button" disabled={busy} onClick={() => void updateEvent(item,{status:item.status === "live" ? "draft" : "live"})}>{item.status === "live" ? "UNPUBLISH" : "PUBLISH EVENT"}</button>
                  <button type="button" disabled={busy} onClick={() => void review(item)}>REVIEW ({item.counts.pending})</button>
                  <button type="button" className="event-delete-button" disabled={busy} onClick={() => void deleteEvent(item)}>DELETE EVENT</button>
                  {item.status === "live" ? <button type="button" disabled={busy} onClick={() => void updateEvent(item,{guest_upload_enabled:!item.guest_upload_enabled})}>{item.guest_upload_enabled ? "PAUSE UPLOADS" : "OPEN UPLOADS"}</button> : null}
                </div>
              </article>)}</div> : <div className="event-dashboard-empty">Your events will appear here. Create your first collection to get started.</div>}
            </section>
          </div>
          {selected ? <section className="event-dashboard-panel event-review-panel">
            <div className="event-review-heading"><div><span className="event-dashboard-eyebrow">MODERATION & ALBUM MANAGEMENT</span><h2>{selected.event_name} <em>submissions.</em></h2></div><button type="button" onClick={() => {setSelected(null);setMemories([]);}}>CLOSE ×</button></div>
            {busy && !memories.length ? <p>Loading…</p> : memories.length ? <div className="event-review-grid">{memories.map(memory => <article className="event-review-card" key={memory.id}>
              {memory.media_url && memory.media_kind === "photo" ? <img src={memory.media_url} alt="Guest submission" /> : null}
              {memory.media_url && memory.media_kind === "video" ? <video src={memory.media_url} controls playsInline /> : null}
              {memory.message ? <p>{memory.message}</p> : null}<small>FROM {memory.contributor_name || "A GUEST"}</small><small>STATUS · {memory.moderation_status.toUpperCase()}</small>
              <label className="moderator-album-field"><span>FILE THIS CONTRIBUTION IN</span>
                <select value={albumAssignments[memory.id] || ""} onChange={event => setAlbumAssignments(current => ({ ...current, [memory.id]: event.target.value }))}>
                  <option value="">Choose an album</option>
                  {albums.map(album => <option key={album.id} value={album.id}>{album.album_title}</option>)}
                </select>
              </label>
              {creatingAlbumFor === memory.id ? <div className="moderator-create-album"><input value={newAlbumTitle} onChange={event => setNewAlbumTitle(event.target.value)} maxLength={100} placeholder="New album title" /><button type="button" disabled={busy || !newAlbumTitle.trim()} onClick={() => void createModeratorAlbum(memory)}>CREATE</button></div> : <button type="button" className="moderator-new-album" disabled={busy} onClick={() => {setCreatingAlbumFor(memory.id);setNewAlbumTitle("");}}>+ CREATE NEW ALBUM</button>}
              <div>{memory.moderation_status === "pending" ? <><button type="button" disabled={busy || !albumAssignments[memory.id]} onClick={() => void moderate(memory,"approved")}>APPROVE & FILE</button><button type="button" disabled={busy || !albumAssignments[memory.id]} onClick={() => void moderate(memory,"rejected")}>REJECT</button></> : <button type="button" disabled={busy || !albumAssignments[memory.id] || albumAssignments[memory.id] === memory.contributor_album_id} onClick={() => void moveMemory(memory)}>MOVE TO SELECTED ALBUM</button>}</div>
            </article>)}</div> : <div className="event-dashboard-empty">No pending submissions. You are all caught up.</div>}
          </section> : null}
        </> : null}
      </div>
    </main>
    <SiteFooter />
  </div>;
}
