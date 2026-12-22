import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EventConceptGallery } from "@/components/event-concept-gallery";
import { GrandBallroomThemeToggle } from "@/components/grand-ballroom-theme-toggle";
import { getConceptAlbumPreviews, getEventBookConceptById } from "@/lib/event-book-concepts";
import "../concepts.css";

type PageProps = { params: Promise<{ concept: string }> };

export function generateStaticParams() {
  return [{ concept: "grand-celebration" }];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { concept: id } = await params;
  const concept = getEventBookConceptById(id);
  if (!concept) return { title: "Wedding concept preview | The Event Book" };
  return {
    title: `${concept.title} | Amelia & James live Event Book demonstration`,
    description: `Explore the live Amelia & James wedding Event Book: guest contributions, moderated albums, slideshow and final digital keepsake.`,
    robots: { index: false, follow: false, noarchive: true },
  };
}

export default async function EventBookConceptPage({ params }: PageProps) {
  const { concept: id } = await params;
  if (id === "grand-celebration") redirect("/e/amelia-james-grand-ballroom");
  const concept = getEventBookConceptById(id);
  if (!concept) notFound();

  const albums = getConceptAlbumPreviews(concept);
  const enquire = `/contact?service=Event%20Memory%20Experience&message=${encodeURIComponent(`I would like to discuss the ${concept.title} direction for an Event Book.`)}`;

  return <main className={`concept-preview concept-preview--${concept.id}`} data-event-concept={concept.id}>
    <header className="concept-preview-nav">
      <Link href="/services/event-experiences" className="concept-wordmark"><span className="concept-folio" aria-hidden="true">▱</span><span>THE EVENT BOOK<small>BY SUMMIT LEADS</small></span></Link>
      <nav aria-label="Wedding navigation"><a href="#story">THE STORY</a><a href="#albums">THE ALBUMS</a><Link href="/services/event-experiences">EVENT BOOK</Link></nav>
      <GrandBallroomThemeToggle />
      <Link className="concept-nav-cta" href={enquire}>ENQUIRE ↗</Link>
    </header>

    {concept.id === "grand-celebration" ? <section className="concept-hero concept-hero--grand">
      <Image className="concept-hero-background" src={concept.hero} alt="Illustrative black-tie wedding reception" width={2200} height={1467} unoptimized priority sizes="100vw" />
      <div className="concept-hero-shade" aria-hidden="true" />
      <div className="concept-hero-copy"><span className="concept-overline">{concept.label}</span><h1>Amelia <i>&</i><br />James</h1><p>{concept.welcome}</p><div className="concept-hero-details"><span>{concept.venue}</span><i />{concept.location}<i />{concept.date}</div><a className="concept-button" href="#albums">ENTER THE CELEBRATION <span>↓</span></a></div>
      <span className="concept-hero-side-label">A FICTIONAL DESIGN PREVIEW · SUMMIT LEADS</span>
    </section> : <section className={`concept-hero concept-hero--${concept.id}`}>
      <div className="concept-hero-copy"><span className="concept-overline">{concept.label}</span>{concept.id === "modern-atelier" ? <h1>Amelia <i>&</i><br />James</h1> : <h1>Amelia <i>&</i><br />James</h1>}<p>{concept.welcome}</p><div className="concept-hero-details"><span>{concept.venue}</span><i />{concept.location}<i />{concept.date}</div><a className="concept-button" href="#albums">DISCOVER THE DAY <span>↓</span></a></div>
      <figure className="concept-hero-image"><Image src={concept.hero} alt="Illustrative wedding portrait for the concept preview" width={1600} height={1200} unoptimized priority sizes="(max-width: 640px) 100vw, 60vw" /><figcaption>AMELIA &amp; JAMES · AN ILLUSTRATIVE SAMPLE</figcaption></figure>
      <span className="concept-hero-index">01 / 03</span>
    </section>}

    <div className="concept-preview-notice"><span>CONCEPT PREVIEW</span><p>Fictional couple, sample copy and reference photography. This is a design demonstration, not a live event collection. Commissioned guest pages connect to the existing moderated Event Book service.</p><span>PRIVATE MODERATOR ACCESS PROVIDED TO YOUR EVENT TEAM</span></div>

    <section className={`concept-story concept-story--${concept.id}`} id="story">
      <div className="concept-story-heading"><span className="concept-overline">THE STORY / {concept.direction.toUpperCase()}</span><h2>{concept.id === "editorial-estate" ? <>A little more<br /><em>than chance.</em></> : concept.id === "modern-atelier" ? <>A meeting<br />of <em>horizons.</em></> : <>A story in<br /><em>the making.</em></>}</h2><p>{concept.welcome}</p></div>
      <div className="concept-story-copy">{concept.story.map((paragraph, index) => <p key={paragraph}><span>0{index + 1}</span>{paragraph}</p>)}</div>
      <figure className="concept-story-image"><Image src={concept.storyImage} alt={`Wedding detail in the ${concept.title} concept`} width={1200} height={1400} unoptimized loading="lazy" sizes="(max-width: 640px) 100vw, 30vw" /><figcaption>A day, remembered from every angle.</figcaption></figure>
    </section>

    <section className={`concept-albums concept-albums--${concept.id}`} id="albums">
      <div className="concept-section-heading"><span className="concept-overline">THE MEMORY COLLECTION / SAMPLE CONTENT</span><h2>The day belongs<br /><em>to all of us.</em></h2><p>Eight illustrative albums show how the commissioned event page can gather guest and professional memories in one place.</p></div>
      <EventConceptGallery albums={albums} />
    </section>

    <section className={`concept-guestbook concept-guestbook--${concept.id}`}>
      <div className="concept-guestbook-copy"><span className="concept-overline">THE SHARED KEEPSAKE</span><h2>Words we’ll<br /><em>keep.</em></h2><p>On a commissioned event, guests add messages and media through the live contribution form. The event organiser reviews each contribution before it appears in the collection.</p><p className="concept-guestbook-note">This preview contains no active upload or message form. Ask Summit Leads to set up your event’s secure guest link and moderator access.</p><Link className="concept-button" href={enquire}>DISCUSS THIS DIRECTION <span>↗</span></Link></div>
      <div className="concept-guestbook-samples" aria-label="Sample messages in this fictional concept">
        <article><span>ILLUSTRATIVE SAMPLE · MAYA BENNETT</span><blockquote>“May your home always feel a little like this evening—full of warmth, laughter, and people who love you both.”</blockquote></article>
        <article><span>ILLUSTRATIVE SAMPLE · THE OCTOBER FAMILY</span><blockquote>“Our family has never danced quite like that. Thank you for a day we’ll tell the grandchildren about.”</blockquote></article>
        <article><span>ILLUSTRATIVE SAMPLE · OLIVER &amp; CHARLOTTE</span><blockquote>“From the first coffee to the first dance—what a joy to witness your story.”</blockquote></article>
      </div>
    </section>

    <section className={`concept-closing concept-closing--${concept.id}`}>
      <Image src={concept.hero} alt="" aria-hidden="true" width={2200} height={1467} unoptimized loading="lazy" sizes="100vw" />
      <div><span className="concept-overline">A BESPOKE DIGITAL KEEPSAKE</span><h2>Keep the day<br /><em>with you.</em></h2><p>{concept.title} is the Grand Ballroom wedding experience — a bespoke design direction created for your celebration.</p><Link className="concept-button" href={enquire}>PLAN YOUR EVENT EXPERIENCE <span>↗</span></Link><Link className="concept-back-link" href="/services/event-experiences">BACK TO EVENT BOOK PACKAGES</Link></div>
    </section>

    <footer className="concept-preview-footer"><Link href="/services/event-experiences">THE EVENT BOOK · SUMMIT LEADS LTD</Link><span>FICTITIOUS CONCEPT · NOT CLIENT WORK</span><Link href={enquire}>START AN ENQUIRY ↗</Link></footer>
  </main>;
}
