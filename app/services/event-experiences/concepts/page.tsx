import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EVENT_BOOK_CONCEPTS } from "@/lib/event-book-concepts";
import "./concepts-index.css";

export const metadata: Metadata = {
  title: "Wedding concepts | The Event Book",
  description: "Explore three original luxury wedding concept websites for Summit Leads’ bespoke Event Book experience.",
};

export default function EventBookConceptArchivePage() {
  return (
    <main className="concept-archive">
      <header className="concept-archive-nav">
        <Link className="concept-archive-brand" href="/services/event-experiences" aria-label="The Event Book by Summit Leads">
          <span>THE EVENT BOOK</span>
          <small>BY SUMMIT LEADS</small>
        </Link>
        <Link className="concept-archive-back" href="/services/event-experiences">BACK TO EVENT BOOK ↗</Link>
      </header>

      <section className="concept-archive-hero">
        <span className="concept-archive-kicker">THE EVENT BOOK / WEDDING CONCEPTS</span>
        <h1>Three ways to<br /><em>remember the day.</em></h1>
        <p>Explore the original Event Book wedding concepts. Each direction opens a complete illustrative website with its own atmosphere, story, and visual design.</p>
        <a className="concept-archive-scroll" href="#directions">DISCOVER THE THREE DIRECTIONS <span aria-hidden="true">↓</span></a>
      </section>

      <section className="concept-archive-list" id="directions" aria-label="Wedding design concepts">
        {EVENT_BOOK_CONCEPTS.map((concept, index) => (
          <article className="concept-archive-card" data-concept={concept.id} key={concept.id}>
            <Link className="concept-archive-visual" href={`/services/event-experiences/concepts/${concept.id}`} aria-label={`Explore ${concept.title}`}>
              <Image src={concept.hero} alt="" fill unoptimized priority={index === 0} sizes="(max-width: 700px) 100vw, 55vw" />
              <span className="concept-archive-image-number">0{index + 1} / 03</span>
              <span className="concept-archive-image-action">OPEN THE CONCEPT ↗</span>
            </Link>
            <div className="concept-archive-copy">
              <span className="concept-archive-index">DIRECTION 0{index + 1} · THE EVENT BOOK</span>
              <h2>{concept.title}</h2>
              <p className="concept-archive-direction">{concept.direction}</p>
              <p>{concept.welcome}</p>
              <Link className="concept-archive-enter" href={`/services/event-experiences/concepts/${concept.id}`}>EXPLORE THIS WEBSITE <span aria-hidden="true">↗</span></Link>
            </div>
          </article>
        ))}
      </section>

      <footer className="concept-archive-footer">
        <Link href="/services/event-experiences">THE EVENT BOOK · SUMMIT LEADS LTD</Link>
        <span>THREE FICTIONAL DESIGN DEMONSTRATIONS</span>
        <Link href="/contact?service=Event%20Memory%20Experience">PLAN YOUR EVENT EXPERIENCE ↗</Link>
      </footer>
    </main>
  );
}
