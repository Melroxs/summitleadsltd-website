"use client";

import { useMemo, useState } from "react";

type Props = { slug: string; eventName: string; eventType: string; eventDate: string | null; venue: string | null };

export function GrandBallroomInvitation({ slug, eventName, eventType, eventDate, venue }: Props) {
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const href = typeof window !== "undefined" ? window.location.origin + "/e/" + slug : "https://summitleadsltd.com/e/" + slug;
  const date = eventDate ? new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(eventDate + "T12:00:00Z")) : "The celebration";
  const qr = "https://api.qrserver.com/v1/create-qr-code/?size=240x240&format=svg&margin=1&color=171315&bgcolor=f5eee2&data=" + encodeURIComponent(href);
  const svg = useMemo(() => `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="#171315"/><rect x="32" y="32" width="1016" height="1286" fill="none" stroke="#c6a16e" stroke-width="2"/><text x="540" y="150" fill="#c6a16e" font-family="Georgia,serif" font-size="30" text-anchor="middle" letter-spacing="8">THE GRAND BALLROOM</text><text x="540" y="280" fill="#f3ede4" font-family="Georgia,serif" font-size="82" text-anchor="middle">${eventName.replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text><text x="540" y="390" fill="#c6a16e" font-family="Georgia,serif" font-size="32" text-anchor="middle" font-style="italic">An invitation to share in the memories</text><text x="540" y="485" fill="#b8aaa2" font-family="Arial,sans-serif" font-size="25" text-anchor="middle">${eventType.toUpperCase()} · ${date}</text><text x="540" y="545" fill="#b8aaa2" font-family="Arial,sans-serif" font-size="22" text-anchor="middle">${(venue||"").replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text><rect x="370" y="650" width="340" height="340" fill="#f5eee2"/><image href="${qr}" x="420" y="700" width="240" height="240"/><text x="540" y="1060" fill="#f3ede4" font-family="Georgia,serif" font-size="38" text-anchor="middle">Scan to contribute</text><text x="540" y="1120" fill="#c6a16e" font-family="Arial,sans-serif" font-size="20" text-anchor="middle">PHOTOGRAPHS · FILMS · WORDS</text><text x="540" y="1230" fill="#b8aaa2" font-family="Arial,sans-serif" font-size="17" text-anchor="middle">A keepsake by THE EVENT BOOK · SUMMIT LEADS</text></svg>`, [eventName,eventType,date,venue,qr]);
  const downloadHref = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  const shareText = `You're invited to contribute memories to ${eventName} — ${date}. Add your photos, videos or message here: ${href}`;
  const encoded = encodeURIComponent(shareText);
  async function copyLink() { try { await navigator.clipboard.writeText(href); setCopied(true); } catch { setCopied(false); } }
  async function nativeShare() { if (navigator.share) { try { await navigator.share({ title: eventName + " — Event Book invitation", text: shareText, url: href }); } catch {} } else setShareOpen(true); }
  return <section className="grand-invitation-section" aria-label="Invitation to contribute">
    <div className="grand-invitation-intro"><span>THE DIGITAL INVITATION</span><h2>Be part of<br/><em>the memories.</em></h2><p>Share this invitation with the people who made the celebration special. Scan the code or open the event link to add your photographs, films and words.</p></div>
    <article className="grand-invitation-card">
      <div className="grand-invitation-frame"><span className="grand-invitation-kicker">THE GRAND BALLROOM · AN INVITATION</span><h3>{eventName}</h3><i className="grand-invitation-rule" /><p className="grand-invitation-event">{eventType} · {date}</p>{venue ? <p className="grand-invitation-venue">{venue}</p> : null}<div className="grand-invitation-qr"><img src={qr} alt="QR code linking to the live event page" /><span>SCAN TO CONTRIBUTE</span></div><p className="grand-invitation-note">PHOTOGRAPHS · FILMS · WORDS<br/>A KEEPSAKE, MADE TOGETHER</p><span className="grand-invitation-brand">THE EVENT BOOK <i>BY SUMMIT LEADS</i></span></div>
      <div className="grand-invitation-actions"><button type="button" onClick={nativeShare}>SHARE INVITATION ↗</button><button type="button" onClick={()=>setShareOpen(v=>!v)}>{shareOpen?"CLOSE SHARE OPTIONS":"MORE SHARE OPTIONS +"}</button><a href={downloadHref} download="amelia-james-event-invitation.svg">DOWNLOAD INVITATION ↓</a><button type="button" onClick={copyLink}>{copied?"LINK COPIED ✓":"COPY EVENT LINK"}</button></div>
      {shareOpen ? <div className="grand-invitation-share"><a target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encoded}`}>WhatsApp ↗</a><a target="_blank" rel="noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(href)}`}>Facebook ↗</a><a target="_blank" rel="noreferrer" href={`https://www.facebook.com/dialog/send?link=${encodeURIComponent(href)}&app_id=145634995501895&redirect_uri=${encodeURIComponent(href)}`}>Messenger ↗</a><a target="_blank" rel="noreferrer" href={`https://t.me/share/url?url=${encodeURIComponent(href)}&text=${encoded}`}>Telegram ↗</a><a href={`mailto:?subject=${encodeURIComponent(eventName+" invitation")}&body=${encoded}`}>Email ↗</a></div>:null}
    </article>
  </section>;
}
