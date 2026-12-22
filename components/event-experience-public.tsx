import Link from "next/link";
import Image from "next/image";
import { AmbientVideo } from "@/components/ambient-video";
import { EventGuestForm } from "@/components/event-guest-form";
import { GrandBallroomInvitation } from "@/components/grand-ballroom-invitation";
import type { EventBookConcept } from "@/lib/event-book-concepts";

type PublicMemory = {
  id: string;
  contributor_name: string | null;
  message: string | null;
  media_kind: "photo" | "video" | "message";
  created_at: string;
  media_url: string | null;
  contributor_album_id: string | null;
};

type PublicAlbum = {
  id: string;
  contributor_name: string;
  album_title: string;
  item_count: number;
  cover_url: string | null;
};

type PublicEvent = {
  slug: string;
  event_name: string;
  event_type: string;
  event_date: string | null;
  venue: string | null;
  welcome_message: string | null;
  cover_url: string | null;
  guest_upload_enabled: boolean;
};

export type EventExperienceData = {
  event: PublicEvent;
  memories: PublicMemory[];
  albums: PublicAlbum[];
};

const VIDEO_URL = /\.(mp4|m4v|mov|webm|ogv)(?:[?#]|$)/i;

function Media({ url, alt, priority = false }: { url: string | null; alt: string; priority?: boolean }) {
  if (!url) return <div className="live-event-placeholder" aria-hidden="true"><span>THE EVENT BOOK</span></div>;
  return VIDEO_URL.test(url)
    ? <AmbientVideo className="live-event-photo" src={url} label={alt} />
    : <Image className="live-event-photo" src={url} alt={alt} width={1600} height={1200} unoptimized priority={priority} sizes="(max-width: 768px) 100vw, 50vw" />;
}

function EventDate({ date }: { date: string | null }) {
  if (!date) return null;
  const label = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
  return <span>{label}</span>;
}

function EventHeader({ concept }: { concept: EventBookConcept }) {
  return <header className="live-event-header">
    <Link href="/services/event-experiences" aria-label="The Event Book by Summit Leads">SUMMIT LEADS <i>·</i> THE EVENT BOOK</Link>
    <span>{concept.title.toUpperCase()}</span>
    <Link href="#contribute">SHARE A MEMORY ↗</Link>
  </header>;
}

function EventActions({ slug }: { slug: string }) {
  return <nav className="live-event-actions" aria-label="Event memory links">
    <Link href={`/e/${slug}/slideshow`}>OPEN VENUE SLIDESHOW ↗</Link>
    <Link href={`/e/${slug}/book`}>VIEW / PRINT DIGITAL BOOK ↗</Link>
  </nav>;
}

function AlbumCollection({ albums, slug }: { albums: PublicAlbum[]; slug: string }) {
  return <section className="live-event-albums" id="albums">
    <div className="live-section-heading"><span>THE MEMORY COLLECTION</span><h2>Every perspective, <em>together.</em></h2><p>Albums gather the photographs and words approved by the event organiser.</p></div>
    {albums.length ? <div className="live-album-grid">{albums.map((album) => <Link className="live-album-card" href={`/e/${slug}/album/${album.id}`} key={album.id}>
      <div className="live-album-cover">{album.cover_url ? <Media url={album.cover_url} alt={`${album.album_title} cover`} /> : <span aria-hidden="true">✦</span>}<small>{album.item_count} {album.item_count === 1 ? "MEMORY" : "MEMORIES"}</small></div>
      <span className="live-album-by">{album.contributor_name}</span><h3>{album.album_title}</h3><span className="live-album-open">OPEN ALBUM ↗</span>
    </Link>)}</div> : <div className="live-empty-state"><span aria-hidden="true">✦</span><p>Approved contribution albums will appear here.</p></div>}
  </section>;
}

function RecentMemories({ memories }: { memories: PublicMemory[] }) {
  const visible = memories.filter((memory) => memory.media_url || memory.message).slice(0, 6);
  if (!visible.length) return null;
  return <section className="live-event-moments">
    <div className="live-section-heading"><span>APPROVED CONTRIBUTIONS</span><h2>Moments <em>we keep.</em></h2></div>
    <div className="live-memory-grid">{visible.map((memory) => <article className="live-memory-card" key={memory.id}>
      {memory.media_url ? <Media url={memory.media_url} alt="An approved memory shared by an event guest" /> : null}
      {memory.message ? <blockquote>{memory.message}</blockquote> : null}
      {memory.contributor_name ? <small>SHARED BY {memory.contributor_name.toUpperCase()}</small> : null}
    </article>)}</div>
  </section>;
}

function GuestContribution({ event, concept }: { event: PublicEvent; concept: EventBookConcept }) {
  return <section className="live-event-contribute" id="contribute">
    <div className="live-contribute-copy"><span>YOUR MOMENT BELONGS HERE</span><h2>Add to the <em>story.</em></h2><p>Share a photo, a short video or a message. Every contribution is sent to the event organiser for review before it appears in the collection.</p><div className="live-contribute-note"><strong>{concept.title}</strong><span>Secure guest contributions · organiser-reviewed publication</span></div></div>
    <div className="live-contribute-form"><EventGuestForm slug={event.slug} enabled={event.guest_upload_enabled} /></div>
  </section>;
}

export function EventExperiencePublic({ data, concept }: { data: EventExperienceData; concept: EventBookConcept }) {
  const { event, albums, memories } = data;
  const image = <Media url={event.cover_url} alt={`${event.event_name} event cover`} priority />;
  const details = <div className="live-event-meta"><EventDate date={event.event_date} />{event.venue ? <span>{event.venue}</span> : null}</div>;
  const intro = event.welcome_message || "A shared collection of the photographs, films and words that make this gathering yours.";
  const body = <>
    <EventHeader concept={concept} />
    {concept.id === "editorial-estate" ? <>
      <section className="live-hero live-hero--estate"><div className="live-hero-copy"><span className="live-eyebrow">{event.event_type.toUpperCase()} · A SHARED MEMORY COLLECTION</span><h1>{event.event_name}</h1>{details}<p>{intro}</p><a className="live-primary-link" href="#contribute">SHARE A MEMORY <span>↓</span></a></div><div className="live-hero-image">{image}</div></section>
      <section className="live-story live-story--estate"><div><span className="live-eyebrow">A DAY MADE RICHER BY EVERYONE</span><h2>All the moments.<br /><em>Kept close.</em></h2></div><p>Every guest sees a different part of the day. Add your photograph, film or a few words, and help the event collection grow into a keepsake everyone can return to.</p></section>
      <AlbumCollection albums={albums} slug={event.slug} /><RecentMemories memories={memories} /><GuestContribution event={event} concept={concept} />
    </> : null}
    {concept.id === "modern-atelier" ? <>
      <section className="live-hero live-hero--atelier"><div className="live-hero-copy"><span className="live-eyebrow">{event.event_type.toUpperCase()} · EVENT COLLECTION</span><h1>{event.event_name}</h1>{details}<p>{intro}</p><a className="live-primary-link" href="#contribute">CONTRIBUTE TO THE COLLECTION <span>↗</span></a></div><div className="live-hero-image">{image}<span className="live-image-index">01 / THE EVENT</span></div></section>
      <section className="live-story live-story--atelier"><span className="live-eyebrow">BEFORE · DURING · AFTER</span><h2>A shared archive<br />of <em>this day.</em></h2><p>The moments gathered here are contributed by guests and curated by the event organiser. Explore the albums, revisit approved memories, and add the view only you could capture.</p></section>
      <AlbumCollection albums={albums} slug={event.slug} /><GuestContribution event={event} concept={concept} /><RecentMemories memories={memories} />
    </> : null}
    {concept.id === "grand-celebration" ? <>
      <section className="live-hero live-hero--grand"><div className="live-hero-image">{image}</div><div className="live-hero-copy"><span className="live-eyebrow">{event.event_type.toUpperCase()} · AN EVENING TO REMEMBER</span><h1>{event.event_name}</h1>{details}<p>{intro}</p><a className="live-primary-link" href="#albums">ENTER THE MEMORY COLLECTION <span>↓</span></a></div></section>
      <GrandBallroomInvitation slug={event.slug} eventName={event.event_name} eventType={event.event_type} eventDate={event.event_date} venue={event.venue} />
      <section className="live-story live-story--grand"><span className="live-eyebrow">A SHARED STORY</span><h2>The people.<br /><em>The feeling.</em></h2><p>Approved guest photographs, short films and messages become part of a private event collection, ready to revisit long after the celebration.</p></section>
      <RecentMemories memories={memories} /><AlbumCollection albums={albums} slug={event.slug} /><GuestContribution event={event} concept={concept} />
    </> : null}
    <section className="live-event-end"><EventActions slug={event.slug} /><span>THE EVENT BOOK · MADE TO KEEP THE MOMENTS THAT MATTER.</span></section>
    <section className="live-moderator-cta" aria-label="Moderator dashboard access">
      <div className="live-moderator-cta-copy"><span className="live-eyebrow">FOR THE EVENT MODERATORS</span><h2>Curate the <em>memories.</em></h2><p>Review guest contributions, approve the moments to share, and manage this event’s collection.</p></div>
      <Link className="live-moderator-cta-link" href="/event-book/dashboard">MODERATOR DASHBOARD <span aria-hidden="true">↗</span></Link>
    </section>
    <footer className="live-event-footer"><Link href="/services/event-experiences">A SUMMIT LEADS EXPERIENCE ↗</Link><span>CONTRIBUTIONS ARE REVIEWED BY THE EVENT ORGANISER</span></footer>
  </>;

  return <main className={`live-event experience-${concept.id}`} data-event-concept={concept.id}>
    {body}
  </main>;
}
