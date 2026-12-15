import Image from "next/image";
import { notFound } from "next/navigation";
import { AmbientVideo } from "@/components/ambient-video";
import { EventGuestForm } from "@/components/event-guest-form";
import { getEventTheme, eventThemeStyle } from "@/lib/event-themes";
import { getPublicEvent } from "@/lib/event-data";
import { getEventBookConceptFromTheme } from "@/lib/event-book-concepts";
import { EventExperiencePublic } from "@/components/event-experience-public";
import "./event-cover.css";
import "./event-concepts.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Memory = {
  id: string;
  contributor_name: string | null;
  message: string | null;
  media_kind: "photo" | "video" | "message";
  created_at: string;
  media_url: string | null;
  contributor_album_id: string | null;
};
type ContributorAlbum = {
  id: string;
  contributor_name: string;
  album_title: string;
  item_count: number;
  cover_url: string | null;
  created_at: string;
};

type EventResponse = {
  event: {
    slug: string;
    event_name: string;
    event_type: string;
    event_date: string | null;
    venue: string | null;
    welcome_message: string | null;
    cover_url: string | null;
    guest_upload_enabled: boolean;
    theme_config: unknown;
  };
  memories: Memory[];
  albums: ContributorAlbum[];
};

// A cover URL can point at a photo or a video. Use the file extension to pick the right element.
const VIDEO_URL = /\.(mp4|m4v|mov|webm|ogv)(?:[?#]|$)/i;
function isVideoCover(url: string) {
  return VIDEO_URL.test(url);
}

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicEvent<EventResponse>(slug);
  if (!data) notFound();

  const event = data.event;
  const theme = getEventTheme(event.theme_config);
  const concept = getEventBookConceptFromTheme(theme);
  if (concept) {
    return <EventExperiencePublic data={{ event, memories: data.memories, albums: data.albums || [] }} concept={concept} />;
  }
  const dateLabel = event.event_date
    ? new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${event.event_date}T12:00:00Z`))
    : null;

  return (
    <main className="event-public-page" data-event-theme={theme.id} data-event-font={theme.fontStyle} style={eventThemeStyle(theme)}>
      <header className="event-public-top"><a href="https://summitleadsltd.com" aria-label="Summit Leads home">SUMMIT LEADS <span>·</span> THE EVENT BOOK</a><span>SHARED MEMORIES</span></header>
      <section className="event-public-hero">
        {event.cover_url ? <div className="event-cover-image">
          {isVideoCover(event.cover_url)
            ? <AmbientVideo src={event.cover_url} className="event-ambient-video" label="Event cover video" />
            : <Image src={event.cover_url} alt="" width={1600} height={1000} unoptimized sizes="100vw" />}
        </div> : null}
        <div className="event-hero-content">
          <span className="event-eyebrow">{event.event_type.toUpperCase()} · A SHARED MEMORY COLLECTION</span>
          <h1>{event.event_name}</h1>
          <div className="event-meta">{dateLabel ? <span>{dateLabel}</span> : null}{event.venue ? <span>{event.venue}</span> : null}</div>
          {event.welcome_message ? <p className="event-welcome">{event.welcome_message}</p> : <p className="event-welcome">Every guest has a story. Add your moment to the collection and help make this day unforgettable.</p>}
        </div>
      </section>
      <section className="event-contribute-section">
        <div className="event-section-heading"><span className="event-eyebrow">YOUR MOMENT BELONGS HERE</span><h2>Add to the <em>story.</em></h2><p>Share a photo, a video or a message. Your contribution will be reviewed by the event organiser before it appears in the collection.</p></div>
        <EventGuestForm slug={event.slug} enabled={event.guest_upload_enabled} />
      </section>
      <section className="event-gallery-section"><div className="event-memory-actions"><a href={"/e/"+event.slug+"/slideshow"}>OPEN VENUE SLIDESHOW ↗</a><a href={"/e/"+event.slug+"/book"}>VIEW / PRINT DIGITAL BOOK ↗</a></div>
        <div className="event-section-heading"><span className="event-eyebrow">THE MEMORY COLLECTION</span><h2>Moments <em>together.</em></h2><p>Only memories approved by the organiser are shown here.</p></div>
        {data.albums?.length ? <div className="contributor-album-grid">
          {data.albums.map((album) => <a className="contributor-album-card" href={`/e/${event.slug}/album/${album.id}`} key={album.id}>
            <div className="contributor-album-cover">
              {album.cover_url
                ? (isVideoCover(album.cover_url)
                  ? <AmbientVideo src={album.cover_url} className="event-ambient-video" label={`${album.album_title} cover video`} />
                  : <Image src={album.cover_url} alt="" width={1200} height={900} unoptimized loading="lazy" sizes="(max-width: 760px) 100vw, 33vw" />)
                : <span>✦</span>}
              <small>{album.item_count} {album.item_count === 1 ? "MEMORY" : "MEMORIES"}</small>
            </div>
            <div className="contributor-album-info"><span>{album.contributor_name}</span><h3>{album.album_title}</h3><small>OPEN CONTRIBUTION ALBUM ↗</small></div>
          </a>)}
        </div> : <div className="event-empty-gallery"><span>✦</span><p>The first contribution albums will appear here once memories are approved.</p></div>}
      </section>
      <footer className="event-public-footer"><span>THE EVENT BOOK</span><span>MADE TO KEEP THE MOMENTS THAT MATTER.</span><a href="https://summitleadsltd.com/services/event-experiences">A SUMMIT LEADS EXPERIENCE ↗</a></footer>
    </main>
  );
}
