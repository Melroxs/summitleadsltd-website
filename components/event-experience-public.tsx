import Link from "next/link";
import weddingImageOne from "@/lib/ChatGPT Image Dec 22, 2026, 10_19_52 AM.jpg";
import weddingImageTwo from "@/lib/ChatGPT Image Dec 22, 2026, 10_21_08 AM.jpg";
import weddingImageThree from "@/lib/ChatGPT Image.jpg";
import weddingImageFour from "@/lib/pexels-buselliyy-39352699.jpg";
import weddingImageFive from "@/lib/pexels-buselliyy-39387066.jpg";
import weddingImageSix from "@/lib/pexels-luisbecerrafotografo-5931675.jpg";
import Image from "next/image";
import { AmbientVideo } from "@/components/ambient-video";
import { EventGuestForm } from "@/components/event-guest-form";
import { GrandCelebrationInvitation } from "@/components/grand-celebration-invitation";
import { getConceptAlbumPreviews, type EventBookConcept } from "@/lib/event-book-concepts";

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
    <a href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/event-public-album-download?slug=${encodeURIComponent(slug)}`}>DOWNLOAD THE COMPLETE APPROVED ALBUM ↗</a>
  </nav>;
}

function AlbumCollection({ albums, slug }: { albums: PublicAlbum[]; slug: string }) {
  return <section className="live-event-albums" id="albums">
    <div className="live-section-heading"><span>THE MEMORY COLLECTION</span><h2>Every perspective, <em>together.</em></h2><p>Albums gather the photographs and words approved by the event organiser.</p><a className="live-primary-link" href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/event-public-album-download?slug=${encodeURIComponent(slug)}`}>DOWNLOAD THE COMPLETE APPROVED ALBUM ↗</a></div>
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
  const albumPreviewByTitle = new Map(getConceptAlbumPreviews(concept).map((preview) => [preview.title, preview]));
  const image = <Media url={event.cover_url || (concept.id === "grand-celebration" ? concept.hero : null)} alt={`${event.event_name} event cover`} priority />;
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
      <div className="grand-live-page">
        <header className="grand-live-header">
          <Link href="/services/event-experiences" className="grand-live-brand">SUMMIT LEADS <i>·</i> THE EVENT BOOK</Link>
          <nav aria-label="Wedding page navigation">
            <a href="#story">OUR STORY</a><a href="#albums">THE ALBUMS</a><a href="#film">THE FILM</a><a href="#guestbook">GUESTBOOK</a>
          </nav>
          <a className="grand-live-header-cta" href="#contribute">SHARE A MEMORY <span>↗</span></a>
        </header>

        <section className="grand-live-hero">
          <div className="grand-live-hero-image"><Image className="live-event-photo" src={weddingImageOne} alt="Amelia and James wedding celebration" width={1800} height={1200} priority sizes="100vw" /></div>
          <div className="grand-live-hero-shade" />
          <div className="grand-live-hero-copy">
            <p className="grand-live-kicker">{event.event_type.toUpperCase()} · SATURDAY, 12 DECEMBER 2026</p>
            <span className="grand-live-rule" />
            <h1>{event.event_name}</h1>
            <p className="grand-live-hero-subtitle">A NIGHT TO REMEMBER</p>
            <a href="#story" className="grand-live-enter">ENTER THE EVENING <span>↓</span></a>
          </div>
          <span className="grand-live-side-label">{event.venue || "THE BELVEDERE PALACE · VIENNA"}</span>
          <div className="grand-live-hero-bottom"><span>AN EVENT BOOK WEDDING EXPERIENCE</span><a href="#contribute">SHARE YOUR MOMENT ↗</a></div>
        </section>

        <GrandCelebrationInvitation slug={event.slug} eventName={event.event_name} eventType={event.event_type} eventDate={event.event_date} venue={event.venue} />

        <div className="grand-live-welcome"><span>A + J</span><p>{intro}</p><a href="#albums">COME IN <span>↓</span></a></div>

        <section className="grand-live-story" id="story">
          <div className="grand-live-section-kicker"><span>01</span><span>OUR STORY</span><i /></div>
          <div className="grand-live-story-grid">
            <div className="grand-live-story-heading"><p className="grand-live-eyebrow">AMELIA &amp; JAMES</p><h2>A story in<br /><em>the making.</em></h2>
              <div className="grand-live-venue-meta"><span>THE WEDDING</span><b>{event.venue || "The Belvedere Palace"}</b><span>VIENNA · {event.event_date ? new Intl.DateTimeFormat("en",{day:"2-digit",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(event.event_date+"T12:00:00Z")).toUpperCase() : "12 DECEMBER 2026"}</span></div>
            </div>
            <div className="grand-live-story-photo"><Image className="live-event-photo" src={weddingImageTwo} alt="An intimate wedding moment from Amelia and James’s celebration" width={1400} height={1600} sizes="(max-width: 768px) 100vw, 40vw" /><span>THE DAY, AS IT FELT</span></div>
            <div className="grand-live-story-copy">
              <p><i>01</i>Amelia and James first met at a winter concert in Vienna. Neither had planned to stay for the after-party; neither left before the last song.</p>
              <p><i>02</i>Two years later, James returned to the concert hall with a ring in his coat pocket. The orchestra played the piece they had heard that first night.</p>
              <p><i>03</i>They returned to Vienna for one unforgettable evening among family, old friends and new beginnings. Every photograph holds a little more of it than words can say.</p>
              <div className="grand-live-signoff">With love, <em>Amelia &amp; James</em></div>
            </div>
          </div>
        </section>

        <div className="grand-live-interlude"><i /><span>12 · XII · MMXXVI</span><p>THE THINGS WE KEEP<br /><em>ARE THE THINGS WE SHARE.</em></p><i /></div>


        <section className="grand-live-albums" id="albums">
          <div className="grand-live-content">
            <div className="grand-live-section-kicker"><span>02</span><span>SHARED ALBUMS</span><i /><a href="#contribute">ADD TO THE STORY ↗</a></div>
            <div className="grand-live-albums-intro"><div><p className="grand-live-eyebrow">EVERY ANGLE, EVERY VOICE</p><h2>The day belongs<br /><em>to all of us.</em></h2></div><p>A collection of the official photographs, the family albums, the dance-floor evidence and every moment that happened just outside the frame.</p></div><a className="grand-live-album-note" href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/event-public-album-download?slug=${encodeURIComponent(event.slug)}`}><span>↓</span><p><b>Download the complete approved digital album.</b> A single ZIP archive of the final organiser-approved collection.</p><span>DOWNLOAD ↗</span></a>
            {albums.length ? <div className="grand-live-album-grid">{albums.map((album,index)=>{const preview=albumPreviewByTitle.get(album.album_title);const coverUrl=album.cover_url || preview?.cover || concept.storyImage;return <Link className="grand-live-album-card" href={`/e/${event.slug}/album/${album.id}`} key={album.id}>
              <div className="grand-live-album-cover"><Media url={coverUrl} alt={album.cover_url ? album.album_title : `${album.album_title} illustrative album cover`} /><small>{String(index+1).padStart(2,"0")}</small><b>{album.item_count} {album.item_count===1?"MEMORY":"MEMORIES"}</b>{!album.cover_url ? <em className="grand-live-album-preview-label">ILLUSTRATIVE COVER</em> : null}</div>
              <div className="grand-live-album-copy"><h3>{album.album_title}</h3><p>{album.contributor_name}</p><span>VIEW ALBUM ↗</span></div>
            </Link>})}</div> : <div className="grand-live-empty">The first shared albums will appear here as approved memories are added.</div>}
            <div className="grand-live-album-note"><span>✳</span><p><b>A family album is a shared place.</b> Add your moments to the collection and help preserve the day from every point of view.</p><a href="#contribute">CONTRIBUTE ↗</a></div>
          </div>
        </section>

        <section className="grand-live-film" id="film">
          <div className="grand-live-content">
            <div className="grand-live-section-kicker"><span>03</span><span>THE FILM &amp; LITTLE MOMENTS</span><i /></div>
            <div className="grand-live-film-layout">
              <div className="grand-live-film-copy"><p className="grand-live-eyebrow">MOTION, MEMORY, MUSIC</p><h2>Some things<br />are better <em>heard.</em></h2><p>Voices between the speeches. The first note of the song. A room full of people who know every word. Explore the moments shared by the people who were there.</p><a href="#albums">EXPLORE THE MOMENTS ↗</a></div>
              <div className="grand-live-film-gallery">
                {memories.filter(m=>m.media_url).slice(0,4).map((memory,index)=><div className={`grand-live-film-tile grand-live-film-tile-${index}`} key={memory.id}><Media url={memory.media_url} alt="A shared wedding memory" /><span>{memory.contributor_name || "A WEDDING MEMORY"}</span></div>)}
                {!memories.some(m=>m.media_url) ? <div className="grand-live-film-placeholder"><Image className="live-event-photo" src={weddingImageThree} alt="Wedding reception details" width={1400} height={1000} sizes="(max-width: 768px) 100vw, 50vw" /><span>THE WEDDING · A SHARED MEMORY</span></div> : null}
              </div>
            </div>
          </div>
        </section>

        <section className="grand-live-contribute-band">
          <div className="grand-live-contribute-image"><Image className="live-event-photo" src={weddingImageFour} alt="Wedding celebration with family and friends" width={1400} height={1000} sizes="(max-width: 768px) 100vw, 50vw" /></div>
          <div className="grand-live-contribute-copy"><p className="grand-live-eyebrow">YOUR VIEW BELONGS HERE</p><h2>You were there.<br /><em>We&apos;d love to see it.</em></h2><p>The blurry one. The one before the speeches. The one only your table could have taken. Add your photographs, films and messages to the collection.</p><a href="#contribute">ADD YOUR PHOTOGRAPHS ↗</a></div>
        </section>

        <section className="grand-live-guestbook" id="guestbook">
          <div className="grand-live-content">
            <div className="grand-live-section-kicker"><span>04</span><span>A NOTE FOR THE YEARS AHEAD</span><i /></div>
            <div className="grand-live-guestbook-grid"><div><p className="grand-live-eyebrow">LEAVE A LITTLE SOMETHING</p><h2>Words we&apos;ll<br /><em>keep.</em></h2><p className="grand-live-guestbook-intro">For a toast we missed, a memory worth keeping, or a few words for the morning after. Approved guest messages become part of the shared collection.</p></div>
              <div className="grand-live-notes">{memories.filter(m=>m.message).slice(0,4).map(memory=><article key={memory.id}><span>“</span><p>{memory.message}</p><b>{memory.contributor_name || "A wedding guest"}</b></article>)}
              {!memories.some(m=>m.message) ? <p className="grand-live-no-notes">Guest messages will appear here once approved by the event organiser.</p> : null}
              </div>
            </div>
          </div>
        </section>

        <section className="grand-live-venue">
          <div className="grand-live-venue-image"><Image className="live-event-photo" src={weddingImageFive} alt="Elegant wedding venue and reception setting" width={1400} height={1000} sizes="(max-width: 768px) 100vw, 50vw" /></div><div className="grand-live-venue-copy"><p className="grand-live-eyebrow">THE PLACE WE&apos;LL ALWAYS RETURN TO</p><h2>{event.venue || "The Belvedere Palace"}</h2><p>Vienna, Austria<br />{event.event_date ? new Intl.DateTimeFormat("en",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(event.event_date+"T12:00:00Z")) : "12 December 2026"}</p><div className="grand-live-date-stamp"><span>THE DAY</span><b>12<sup>TH</sup> DECEMBER</b><span>TWENTY TWENTY-SIX</span></div><a href={`/e/${event.slug}/slideshow`}>OPEN THE RECEPTION SLIDESHOW ↗</a></div>
        </section>

        <section className="grand-live-closing"><div className="grand-live-closing-mark">A + J</div><p className="grand-live-eyebrow">WITH ALL OUR LOVE</p><h2>Keep the day<br /><em>with us.</em></h2><p>Thank you for being part of our beginning.<br />We&apos;ll come back to these moments for years.</p><span>Amelia &amp; James</span><a href={`/e/${event.slug}/slideshow`}>RELIVE THE EVENING ↗</a></section>

        <section className="grand-live-contribution" id="contribute">
          <div className="grand-live-content grand-live-contribution-grid">
            <div><p className="grand-live-eyebrow">YOUR MOMENT BELONGS HERE</p><h2>Add to the<br /><em>story.</em></h2><p>Share a photo, a short video or a message. Every contribution is sent to the event organiser for review before it appears in the collection.</p><div className="grand-live-secure-note"><b>THE EVENT BOOK</b><span>Secure guest contributions · organiser-reviewed publication</span></div></div>
            <div className="grand-live-form"><EventGuestForm slug={event.slug} enabled={event.guest_upload_enabled} /></div>
          </div>
        </section>

        <section className="grand-live-moderator" aria-label="Moderator dashboard access">
          <div><p className="grand-live-eyebrow">FOR THE EVENT MODERATORS</p><h2>Curate the <em>memories.</em></h2><p>Review guest contributions, approve the moments to share, and manage this event’s collection.</p></div>
          <Link className="grand-live-moderator-link" href="/event-book/dashboard">OPEN MODERATOR DASHBOARD <span aria-hidden="true">↗</span></Link>
        </section>

        <footer className="grand-live-footer"><Link href="/services/event-experiences" className="grand-live-brand">SUMMIT LEADS <i>·</i> THE EVENT BOOK</Link><span>AN EVENT BOOK WEDDING EXPERIENCE<br />DEMONSTRATION · 12.12.26</span><div><Link href={`/e/${event.slug}/slideshow`}>SLIDESHOW ↗</Link><Link href={`/e/${event.slug}/book`}>DIGITAL BOOK ↗</Link></div></footer>
      </div>
    </> : null}
    {concept.id !== "grand-celebration" ? <>
      <section className="live-event-end"><EventActions slug={event.slug} /><span>THE EVENT BOOK · MADE TO KEEP THE MOMENTS THAT MATTER.</span></section>
      <footer className="live-event-footer"><Link href="/services/event-experiences">A SUMMIT LEADS EXPERIENCE ↗</Link><span>CONTRIBUTIONS ARE REVIEWED BY THE EVENT ORGANISER</span></footer>
    </> : null}
  </>;

  return <main className={`live-event experience-${concept.id}`} data-event-concept={concept.id}>
    {body}
  </main>;
}
