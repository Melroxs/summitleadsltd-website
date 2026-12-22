"use client";

import { useEffect, useMemo, useState } from "react";

type Props = {
  slug: string;
  eventName: string;
  eventType: string;
  eventDate: string | null;
  venue: string | null;
};

function escapeXml(value: string) {
  const entities: Record<string, string> = { "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" };
  return value.replace(/[<>&'"]/g, (character) => entities[character] || character);
}

export function GrandCelebrationInvitation({ slug, eventName, eventType, eventDate, venue }: Props) {
  const [origin, setOrigin] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => setOrigin(window.location.origin), []);
  const path = `/e/${encodeURIComponent(slug)}`;
  const eventUrl = origin ? origin + path : path;
  const dateLabel = eventDate
    ? new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
        .format(new Date(`${eventDate}T12:00:00Z`))
    : "A celebration to remember";
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&format=svg&margin=1&color=191514&bgcolor=eee6d9&data=${encodeURIComponent(eventUrl)}`;
  const shareText = `You’re invited to share in the memories of ${eventName}. Add your photos, videos and message here: ${eventUrl}`;
  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(eventUrl);
  const invitationSvg = useMemo(() => {
    const safeName = escapeXml(eventName);
    const safeType = escapeXml(eventType.toUpperCase());
    const safeDate = escapeXml(dateLabel);
    const safeVenue = escapeXml(venue || "");
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#191514"/><rect x="32" y="32" width="1016" height="1286" fill="none" stroke="#c7a86d" stroke-width="2"/>
      <text x="540" y="145" fill="#c7a86d" font-family="Georgia,serif" font-size="28" text-anchor="middle" letter-spacing="8">THE EVENT BOOK</text>
      <text x="540" y="315" fill="#eee6d9" font-family="Georgia,serif" font-size="78" text-anchor="middle">${safeName}</text>
      <text x="540" y="425" fill="#c7a86d" font-family="Georgia,serif" font-size="32" font-style="italic" text-anchor="middle">An invitation to share in the memories</text>
      <text x="540" y="510" fill="#a99d90" font-family="Arial,sans-serif" font-size="24" text-anchor="middle">${safeType} · ${safeDate}</text>
      <text x="540" y="565" fill="#a99d90" font-family="Arial,sans-serif" font-size="20" text-anchor="middle">${safeVenue}</text>
      <rect x="365" y="650" width="350" height="350" fill="#eee6d9"/>
      <image x="400" y="685" width="280" height="280" xlink:href="${escapeXml(qrUrl)}"/>
      <text x="540" y="1070" fill="#eee6d9" font-family="Georgia,serif" font-size="38" text-anchor="middle">Scan to visit the event</text>
      <text x="540" y="1130" fill="#c7a86d" font-family="Arial,sans-serif" font-size="21" text-anchor="middle">PHOTOGRAPHS · FILMS · WORDS</text>
      <text x="540" y="1235" fill="#a99d90" font-family="Arial,sans-serif" font-size="18" text-anchor="middle">A KEEPSAKE, MADE TOGETHER · SUMMIT LEADS</text>
    </svg>`;
  }, [eventName, eventType, dateLabel, venue, qrUrl]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function shareNative() {
    if (!navigator.share) {
      setShareOpen(true);
      return;
    }
    const eventPageUrl = window.location.origin + path;
    try {
      const imageResponse = await fetch(`${eventPageUrl}/opengraph-image`, { cache: "no-store" });
      if (imageResponse.ok) {
        const imageBlob = await imageResponse.blob();
        const invitationFile = new File([imageBlob], "event-book-invitation.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [invitationFile] })) {
          await navigator.share({
            title: `${eventName} · The Event Book`,
            text: shareText,
            url: eventPageUrl,
            files: [invitationFile],
          });
          return;
        }
      }
      // If the receiving app cannot accept image attachments, share the URL.
      // The event URL carries Open Graph image metadata for a rich link preview.
      await navigator.share({ title: `${eventName} · The Event Book`, text: shareText, url: eventPageUrl });
    } catch {
      // The user may dismiss the native share sheet or their browser may block file sharing.
    }
  }

  return (
    <section className="grand-live-invitation" aria-label="Digital wedding invitation">
      <div className="grand-live-invitation-intro">
        <p className="grand-live-eyebrow">THE DIGITAL INVITATION</p>
        <h2>Be part of<br /><em>the memories.</em></h2>
        <p>Send this invitation to family and friends. They can scan the code or open the event link to visit the wedding collection and contribute their photographs, films and words.</p>
      </div>
      <article className="grand-live-invitation-card">
        <div className="grand-live-invitation-frame">
          <span className="grand-live-invitation-kicker">AN INVITATION TO SHARE</span>
          <h3>{eventName}</h3>
          <i className="grand-live-invitation-rule" />
          <p className="grand-live-invitation-date">{eventType} · {dateLabel}</p>
          {venue ? <p className="grand-live-invitation-venue">{venue}</p> : null}
          <div className="grand-live-invitation-qr">
            <img src={qrUrl} alt="QR code linking to this wedding Event Book" />
            <span>SCAN TO OPEN THE EVENT</span>
          </div>
          <p className="grand-live-invitation-note">PHOTOGRAPHS · FILMS · WORDS<br />A KEEPSAKE, MADE TOGETHER</p>
          <span className="grand-live-invitation-brand">THE EVENT BOOK <i>BY SUMMIT LEADS</i></span>
          <a className="grand-live-invitation-url" href={path}>{eventUrl}</a>
        </div>
        <div className="grand-live-invitation-actions">
          <button type="button" onClick={shareNative}>SHARE INVITATION ↗</button>
          <button type="button" onClick={() => setShareOpen((value) => !value)} aria-expanded={shareOpen}>
            {shareOpen ? "HIDE SHARE OPTIONS −" : "MORE SHARE OPTIONS +"}
          </button>
          <a href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(invitationSvg)}`} download="event-book-wedding-invitation.svg">DOWNLOAD CARD ↓</a>
          <button type="button" onClick={copyLink}>{copied ? "LINK COPIED ✓" : "COPY EVENT LINK"}</button>
        </div>
        {shareOpen ? (
          <div className="grand-live-invitation-share" aria-label="Share invitation options">
            <a href={`https://wa.me/?text=${encodedText}`} target="_blank" rel="noreferrer">WhatsApp ↗</a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noreferrer">Facebook ↗</a>
            <a href={`https://www.facebook.com/dialog/send?link=${encodedUrl}&app_id=145634995501895&redirect_uri=${encodedUrl}`} target="_blank" rel="noreferrer">Messenger ↗</a>
            <a href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`} target="_blank" rel="noreferrer">Telegram ↗</a>
            <a href={`mailto:?subject=${encodeURIComponent(eventName + " · Wedding invitation")}&body=${encodedText}`}>Email ↗</a>
            <a href={`sms:?&body=${encodedText}`}>SMS ↗</a>
          </div>
        ) : null}
      </article>
    </section>
  );
}
