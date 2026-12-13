import { EventGuestForm } from "@/components/event-guest-form";
import type { CommissionedEventDesignId } from "@/lib/event-themes";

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

type EventRecord = {
  slug: string;
  event_name: string;
  event_type: string;
  event_date: string | null;
  venue: string | null;
  welcome_message: string | null;
  cover_url: string | null;
  guest_upload_enabled: boolean;
};

function isVideo(url: string) {
  return /\.(mp4|m4v|mov|webm|ogv)(?:[?#]|$)/i.test(url);
}

function EventCover({ url, name }: { url: string | null; name: string }) {
  if (!url) return <div className="commissioned-cover-placeholder" aria-hidden="true"><span>THE EVENT BOOK</span></div>;
  return <div className="commissioned-cover-media">
    {isVideo(url) ? <video src={url} muted playsInline autoPlay loop preload="metadata" aria-hidden="true" /> : <img src={url} alt={`${name} event cover`} />}
  </div>;
}

function EventDetails({ event, dateLabel }: { event: EventRecord; dateLabel: string | null }) {
  return <div className="commissioned-details">
    {dateLabel ? <span>{dateLabel}</span> : null}
    {event.venue ? <span>{event.venue}</span> : null}
    <span>{event.event_type}</span>
  </div>;
}

function AlbumGrid({ albums, slug }: { albums: ContributorAlbum[]; slug: string }) {
  if (!albums.length) return <div className="commissioned-empty"><p>Shared albums will appear here as approved memories are collected.</p></div>;
  return <div className="commissioned-album-grid">{albums.map((album, index) => <a className="commissioned-album-card" href={`/e/${slug}/album/${album.id}`} key={album.id}>
    <div className="commissioned-album-image">
      {album.cover_url ? (isVideo(album.cover_url) ? <video src={album.cover_url} muted playsInline autoPlay loop preload="metadata" aria-hidden="true" /> : <img src={album.cover_url} alt="" loading="lazy" />) : <span>0{index + 1}</span>}
    </div>
    <div className="commissioned-album-copy"><small>{album.contributor_name} · {album.item_count} {album.item_count === 1 ? "MEMORY" : "MEMORIES"}</small><h3>{album.album_title}</h3><span>OPEN ALBUM ↗</span></div>
  </a>)}</div>;
}

function MemoryGrid({ memories }: { memories: Memory[] }) {
  if (!memories.length) return <div className="commissioned-empty"><p>Approved photographs, films and messages will be gathered here.</p></div>;
  return <div className="commissioned-memory-grid">{memories.map((memory) => <article className="commissioned-memory-card" key={memory.id}>
    {memory.media_url && memory.media_kind === "photo" ? <img src={memory.media_url} alt={`A memory shared by ${memory.contributor_name || "a guest"}`} loading="lazy" /> : null}
    {memory.media_url && memory.media_kind === "video" ? <video src={memory.media_url} controls playsInline preload="metadata" /> : null}
    {memory.message ? <blockquote>{memory.message}</blockquote> : null}
    <small>{memory.contributor_name ? `SHARED BY ${memory.contributor_name}` : "A SHARED MEMORY"}</small>
  </article>)}</div>;
}

export function CommissionedEventExperience({
  event, memories, albums, dateLabel, designId,
}: {
  event: EventRecord;
  memories: Memory[];
  albums: ContributorAlbum[];
  dateLabel: string | null;
  designId: CommissionedEventDesignId;
}) {
  const details = <EventDetails event={event} dateLabel={dateLabel} />;
  const cover = <EventCover url={event.cover_url} name={event.event_name} />;
  const intro = event.welcome_message || "A celebration is made of a thousand little moments. Share yours and help keep the story together.";

  return <main className={`commissioned-event commissioned-event--${designId}`} data-event-design={designId}>
    <header className="commissioned-header"><a href="https://summitleadsltd.com" aria-label="Summit Leads home">SUMMIT LEADS <i>·</i> THE EVENT BOOK</a><span>AN EVENT TO REMEMBER</span></header>

    {designId === "editorial-estate" ? <section className="commissioned-hero commissioned-hero--estate">
      <div className="commissioned-hero-frame">{cover}</div>
      <div className="commissioned-hero-copy"><span className="commissioned-eyebrow">A CELEBRATION OF {event.event_type.toUpperCase()}</span><p className="commissioned-script">A day to remember</p><h1>{event.event_name}</h1>{details}<p className="commissioned-welcome">{intro}</p><a className="commissioned-hero-link" href="#contribute">ADD YOUR MEMORY ↓</a></div>
    </section> : null}

    {designId === "modern-atelier" ? <section className="commissioned-hero commissioned-hero--atelier">
      <div className="commissioned-hero-copy"><span className="commissioned-eyebrow">THE EVENT / {event.event_type.toUpperCase()}</span><h1>{event.event_name}</h1><p className="commissioned-welcome">{intro}</p>{details}<a className="commissioned-hero-link" href="#contribute">CONTRIBUTE TO THE COLLECTION ↗</a></div>
      <div className="commissioned-hero-frame">{cover}<span className="commissioned-image-caption">A SHARED COLLECTION · {event.event_type.toUpperCase()}</span></div>
    </section> : null}

    {designId === "grand-celebration" ? <section className="commissioned-hero commissioned-hero--grand">
      {cover}<div className="commissioned-grand-shade" aria-hidden="true"/><div className="commissioned-hero-copy"><span className="commissioned-eyebrow">THE EVENT BOOK PRESENTS</span><p className="commissioned-script">One extraordinary gathering</p><h1>{event.event_name}</h1>{details}<p className="commissioned-welcome">{intro}</p><a className="commissioned-hero-link" href="#contribute">SHARE A MOMENT ↓</a></div>
    </section> : null}

    <section className="commissioned-story"><div className="commissioned-section-index">01 / THE STORY</div><div><span className="commissioned-eyebrow">MORE THAN ONE POINT OF VIEW</span><h2>Every moment<br/><em>has a place.</em></h2><p>{intro}</p></div><div className="commissioned-story-note"><span>THE EVENT BOOK</span><p>Photographs, short films and messages from the people who made this occasion what it was — collected in one private, beautifully presented space.</p></div></section>

    <section className="commissioned-contribute" id="contribute"><div className="commissioned-section-index">02 / YOUR CONTRIBUTION</div><div className="commissioned-section-heading"><span className="commissioned-eyebrow">YOUR MOMENT BELONGS HERE</span><h2>Add to the <em>story.</em></h2><p>Choose a shared album, add your name and send a photograph, video or message. The organiser reviews every contribution before it is displayed.</p></div><EventGuestForm slug={event.slug} enabled={event.guest_upload_enabled}/></section>

    <section className="commissioned-albums"><div className="commissioned-section-index">03 / THE COLLECTION</div><div className="commissioned-section-heading"><span className="commissioned-eyebrow">MEMORIES, GATHERED TOGETHER</span><h2>Shared <em>albums.</em></h2><p>Explore the collections created by guests. Only consented memories approved by the organiser appear here.</p></div><AlbumGrid albums={albums} slug={event.slug}/></section>

    <section className="commissioned-gallery"><div className="commissioned-section-index">04 / THE MOMENTS</div><div className="commissioned-section-heading"><span className="commissioned-eyebrow">THE APPROVED MEMORY COLLECTION</span><h2>Seen through<br/><em>all of us.</em></h2></div><MemoryGrid memories={memories}/><div className="commissioned-view-links"><a href={`/e/${event.slug}/slideshow`}>OPEN VENUE SLIDESHOW ↗</a><a href={`/e/${event.slug}/book`}>VIEW / PRINT DIGITAL BOOK ↗</a></div></section>

    <footer className="commissioned-footer"><span>THE EVENT BOOK</span><p>THE MOMENTS THAT MATTER, KEPT TOGETHER.</p><a href="https://summitleadsltd.com/services/event-experiences">A SUMMIT LEADS EXPERIENCE ↗</a></footer>
  </main>;
}
