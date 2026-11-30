"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function EventGuestForm({ slug, enabled }: { slug: string; enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!apiUrl || !publicKey) {
      setFeedback({ kind: "error", text: "The contribution form is temporarily unavailable. Please let the event organiser know." });
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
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
      form.reset();
      setFeedback({ kind: "success", text: result.message || "Thank you. Your memory has been sent for review." });
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) return <div className="guest-closed">Guest contributions for this event are currently closed.</div>;

  return (
    <form className="guest-form" onSubmit={submit}>
      <label>
        <span>Your name <small>optional</small></span>
        <input name="contributor_name" maxLength={80} placeholder="How should we credit you?" />
      </label>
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
      <button className="guest-submit" type="submit" disabled={busy}>{busy ? "SENDING…" : "SEND MY MEMORY"} <span aria-hidden="true">↗</span></button>
      {feedback ? <p className={`guest-feedback guest-feedback--${feedback.kind}`} role="status" aria-live="polite">{feedback.text}</p> : null}
      <p className="guest-note">Your contribution stays private until the event organiser approves it. By submitting, you confirm you have permission to share the content. Uploads are retained according to the event collection terms. See our <Link href="/privacy">Privacy Policy</Link> for more information.</p>
    </form>
  );
}
