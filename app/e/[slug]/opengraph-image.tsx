import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import { getPublicEvent } from "@/lib/event-data";

export const runtime = "nodejs";
export const alt = "The Event Book invitation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type EventImageResponse = {
  event: {
    event_name: string;
    event_type: string;
    event_date: string | null;
    venue: string | null;
  };
};

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicEvent<EventImageResponse>(slug);
  const event = data?.event;
  const title = event?.event_name || "The Event Book";
  const date = event?.event_date
    ? new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${event.event_date}T12:00:00Z`))
    : "A celebration to remember";
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") || "https";
  const origin = host ? `${protocol}://${host}` : process.env.NEXT_PUBLIC_SITE_URL || "https://summitleadsltd.com";
  const eventUrl = `${origin}/e/${encodeURIComponent(slug)}`;
  let qrSrc = "";
  try {
    const qrResponse = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=280x280&format=png&margin=8&color=191514&bgcolor=eee6d9&data=${encodeURIComponent(eventUrl)}`, { cache: "force-cache", next: { revalidate: 86400 } });
    if (qrResponse.ok) {
      const bytes = Buffer.from(await qrResponse.arrayBuffer());
      qrSrc = `data:image/png;base64,${bytes.toString("base64")}`;
    }
  } catch {
    // The invitation remains shareable if the optional QR image service is unavailable.
  }

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#191514", color: "#eee6d9", padding: 34, fontFamily: "Georgia", position: "relative" }}>
      <div style={{ width: "100%", height: "100%", border: "2px solid #c7a86d", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "34px 70px", textAlign: "center" }}>
        <div style={{ color: "#c7a86d", fontSize: 20, letterSpacing: 8 }}>THE EVENT BOOK</div>
        <div style={{ fontSize: 58, lineHeight: 1.08, marginTop: 28, maxWidth: 940, overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        <div style={{ display: "flex", width: 58, height: 2, background: "#c7a86d", marginTop: 22 }} />
        <div style={{ color: "#c7a86d", fontSize: 23, fontStyle: "italic", marginTop: 18 }}>{event?.event_type || "A SHARED MEMORY COLLECTION"} · {date}</div>
        <div style={{ color: "#b9aa99", fontSize: 17, marginTop: 9 }}>{event?.venue || "Photographs · Films · Words"}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 26 }}>
          {qrSrc ? <img src={qrSrc} width="116" height="116" alt="QR code linking to this event" /> : null}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", maxWidth: 500 }}>
            <div style={{ fontSize: 25 }}>Share in the memories.</div>
            <div style={{ color: "#c7a86d", fontSize: 16, marginTop: 8 }}>SCAN OR OPEN THE EVENT LINK</div>
            <div style={{ color: "#b9aa99", fontSize: 14, marginTop: 9 }}>{eventUrl}</div>
          </div>
        </div>
        <div style={{ color: "#b9aa99", fontSize: 13, letterSpacing: 3, marginTop: 24 }}>A KEEPSAKE, MADE TOGETHER · SUMMIT LEADS</div>
      </div>
    </div>,
    { ...size },
  );
}
