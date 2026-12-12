"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

const apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
type ContributorProfile = { token: string; firstName: string; lastName: string; albumTitle: string; albumId?: string };

function makeBrowserToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function EventGuestForm({ slug, enabled }: { slug: string; enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [profile, setProfile] = useState<ContributorProfile | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [albumTitle, setAlbumTitle] = useState("");
  const [editingIdentity, setEditingIdentity] = useState(true);
  const [identityLoaded, setIdentityLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`event-book-contributor:${slug}`);
      if (saved) {
        const parsed = JSON.parse(saved) as ContributorProfile;
        if (/^[a-f0-9]{64}$/.test(parsed.token) && parsed.firstName && parsed.lastName && parsed.albumTitle) {
          setProfile(parsed);
          setFirstName(parsed.firstName);
          setLastName(parsed.lastName);
          setAlbumTitle(parsed.albumTitle);
          setEditingIdentity(false);
        }
      }
    } catch {
      // A corrupt or unavailable local profile simply starts a new contributor album.
    }
    setIdentityLoaded(true);
  }, [slug]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!apiUrl || !publicKey) {
      setFeedback({ kind: "error", text: "The contribution form is temporarily unavailable. Please let the event organiser know." });
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !albumTitle.trim()) {
      setFeedback({ kind: "error", text: "Please add your first name, surname and a title for your album." });
      return;
    }

    const form = event.currentTarget;
    const data = new FormData(form);
    const token = profile?.token || makeBrowserToken();
    data.set("contributor_token", token);
    data.set("first_name", firstName.trim());
    data.set("last_name", lastName.trim());
    data.set("album_title", albumTitle.trim());

    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(`${apiUrl}/functions/v1/event-guest?slug=${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { apikey: publicKey },
        body: data,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your contribution could not be sent. Please try again.");

      const nextProfile = { token, firstName: firstName.trim(), lastName: lastName.trim(), albumTitle: albumTitle.trim(), albumId: result.album_id as string | undefined };
      try {
        localStorage.setItem(`event-book-contributor:${slug}`, JSON.stringify(nextProfile));
      } catch {
        // The contribution is safely stored server-side; this browser may simply not retain the shortcut.
      }
      setProfile(nextProfile);
      setEditingIdentity(false);
      form.reset();
      setFeedback({ kind: "success", text: result.message || "Your contribution has been added to your personal album and sent for review." });
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) return <div className="guest-closed">Guest contributions for this event are currently closed.</div>;

  return (
    <form className="guest-form" onSubmit={submit}>
      {!identityLoaded ? <div className="guest-profile-loading">Preparing your personal contribution album…</div> : null}
      {identityLoaded && profile && !editingIdentity ? (
        <div className="guest-saved-profile">
          <div><span>YOUR CONTRIBUTION ALBUM</span><strong>{profile.albumTitle}</strong><small>{profile.firstName} {profile.lastName}</small>
            {profile.albumId ? <Link className="guest-view-album" href={`/e/${slug}/album/${profile.albumId}`}>VIEW MY ALBUM ↗</Link> : null}
          </div>
          <button type="button" onClick={() => setEditingIdentity(true)}>EDIT DETAILS</button>
        </div>
      ) : null}
      {identityLoaded && editingIdentity ? (
        <fieldset className="guest-identity-fields">
          <legend>{profile ? "Update your album details" : "Create your personal album"}</legend>
          <p>We’ll remember these details in this browser for this event, so your next uploads go into the same album.</p>
          <label><span>First name</span><input name="first_name" value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={60} autoComplete="given-name" placeholder="Your first name" required /></label>
          <label><span>Surname</span><input name="last_name" value={lastName} onChange={e => setLastName(e.target.value)} maxLength={60} autoComplete="family-name" placeholder="Your surname" required /></label>
          <label><span>Album title</span><input name="album_title" value={albumTitle} onChange={e => setAlbumTitle(e.target.value)} maxLength={100} placeholder="e.g. Memories with the happy couple" required /></label>
          {profile ? <button type="button" className="guest-cancel-edit" onClick={() => { setFirstName(profile.firstName); setLastName(profile.lastName); setAlbumTitle(profile.albumTitle); setEditingIdentity(false); }}>CANCEL CHANGES</button> : null}
        </fieldset>
      ) : null}
      <label>
        <span>Your message <small>optional if you upload a photo or video</small></span>
        <textarea name="message" maxLength={1500} rows={4} placeholder="Share a wish, a favourite moment or a few words for the hosts…" />
      </label>
      <label className="guest-upload">
        <span>Add a photo or video <small>JPG, PNG, WebP, HEIC, MP4, MOV or WebM · max 50 MB</small></span>
        <input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/heic,video/mp4,video/quicktime,video/webm" />
      </label>
      <label className="guest-consent">
        <input name="consent_to_display" type="checkbox" value="true" required />
        <span>I confirm that I have permission to share this content and agree that the event organiser may review it and display it in the event memory collection.</span>
      </label>
      <button className="guest-submit" type="submit" disabled={busy || !identityLoaded}>{busy ? "SENDING…" : profile && !editingIdentity ? "ADD TO MY ALBUM" : "CREATE ALBUM & SEND"} <span aria-hidden="true">↗</span></button>
      {feedback ? <p className={`guest-feedback guest-feedback--${feedback.kind}`} role="status" aria-live="polite">{feedback.text}</p> : null}
      <p className="guest-note">Your album is remembered on this browser for this event. Your uploads stay private until the event organiser approves them. See our <Link href="/privacy">Privacy Policy</Link> for more information.</p>
    </form>
  );
}
