import type { Metadata } from "next";
import { getPublicEvent } from "@/lib/event-data";
import "./event-guest.css";

type EventMetadataResponse = {
  event: { event_name: string; event_type: string; event_date: string | null; venue: string | null; welcome_message: string | null };
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicEvent<EventMetadataResponse>(slug);
  const event = data?.event;
  const title = event?.event_name ? `${event.event_name} | The Event Book` : "The Event Book | Shared Memories";
  const description = event
    ? [event.event_type, event.event_date, event.venue, event.welcome_message].filter(Boolean).join(" · ").slice(0, 240)
    : "A private event memory collection by The Event Book.";
  const image = `/e/${encodeURIComponent(slug)}/opengraph-image`;

  return {
    title,
    description,
    alternates: { canonical: `/e/${encodeURIComponent(slug)}` },
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: `${title} invitation` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: { index: false, follow: false, noarchive: true },
  };
}

export default function PublicEventLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
