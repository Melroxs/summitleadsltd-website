"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SectionKicker } from "@/components/section-kicker";

const packages = [
  { name: "Essential Memories", price: "R1,250", seasonalPrice: "R750", note: "For intimate celebrations", allowance: "100 assets · 90 photos + 10 videos", storage: "2 GB storage", hosting: "30 days of event-page hosting", items: ["Personalised event landing page", "Unique guest QR code", "Guestbook and event information", "Shared digital gallery", "Moderated final digital album + slideshow package"] },
  { name: "Celebration Experience", price: "R2,500", seasonalPrice: "R2,000", note: "For weddings and milestone events", allowance: "500 assets · 450 photos + 50 videos", storage: "10 GB storage", hosting: "90 days of event-page hosting", items: ["Everything in Essential", "Custom event styling and branding", "Digital invitation elements", "Expanded gallery and event content"] },
  { name: "Premium Event Experience", price: "R4,500", seasonalPrice: "R4,000", note: "For a more immersive event", allowance: "1,500 assets · 1,400 photos + 100 videos", storage: "25 GB storage", hosting: "180 days of event-page hosting", items: ["Everything in Celebration", "Keepsake design", "Live Memory Wall planning", "Enhanced event support and coordination"] },
  { name: "Schools & Corporate", price: "From R5,500", seasonalPrice: "From R5,000", note: "For larger guest communities", allowance: "Custom · starts at 3,000 assets", storage: "Custom · starts at 50 GB", hosting: "Custom hosting period", items: ["Custom-branded event experience", "Large-group guest access planning", "Submission moderation workflow", "Final digital album and slideshow scope agreed per event"] },
];

const steps = [
  ["01", "Make it yours", "We create an event page styled around your names, school, organisation, date and visual identity."],
  ["02", "Share the QR code", "Place the event QR code on invitations, table cards, tickets, signage or keepsakes."],
  ["03", "Collect the moments", "Guests use their phones to contribute photographs, short videos and messages through the agreed event workflow."],
  ["04", "Keep the memories", "The event collection becomes a digital place to revisit and share memories after the celebration."],
];

export default function EventExperiencesPage() {
  const [eventType, setEventType] = useState("Wedding");
  const [guestCount, setGuestCount] = useState("50–150 guests");
  const [message, setMessage] = useState("");
  return (
    <div id="top" className="site-shell">
      <SiteHeader />
      <main className="event-book-page">
        <section className="event-book-hero">
          <div className="event-book-hero-glow" aria-hidden="true" />
          <div className="section-inner event-book-hero-inner">
            <SectionKicker>SUMMIT LEADS LTD / DIGITAL EVENT EXPERIENCES</SectionKicker>
            <p className="event-book-overline">INTRODUCING</p>
            <h1>THE EVENT <em>BOOK.</em></h1>
            <p className="event-book-tagline">Every guest has a story.<br /><em>Every moment belongs in the album.</em></p>
            <p className="event-book-lead">A personalised digital memory experience that brings guest photographs, videos and messages together in one event-branded collection — ready to revisit long after the day is over.</p>
            <div className="event-book-actions">
              <Link className="button button--primary" href="/contact?service=Event%20Memory%20Experience">PLAN YOUR EVENT EXPERIENCE <span aria-hidden="true">↗</span></Link>
              <a className="text-link" href="#how-it-works">SEE HOW IT WORKS ↓</a>
            </div>
            <div className="event-book-hero-foot"><span>WEDDINGS</span><i /> <span>CELEBRATIONS</span><i /> <span>SCHOOLS</span><i /> <span>CORPORATE EVENTS</span></div>
          </div>
          <div className="event-book-orbit event-book-orbit--one" aria-hidden="true" />
          <div className="event-book-orbit event-book-orbit--two" aria-hidden="true" />
        </section>

        <section className="section event-book-intro">
          <div className="section-inner event-book-intro-grid">
            <div><SectionKicker>ONE EVENT. MANY PERSPECTIVES.</SectionKicker><h2>All the moments.<br /><em>In one place.</em></h2></div>
            <div><p>Some of the best memories are captured by guests — the friends around the table, the family on the dance floor, the classmates behind the scenes. But those photographs often end up scattered across phones and group chats.</p><p>The Event Book gives everyone a simple way to contribute to one shared event story. It complements professional photography; it doesn&apos;t replace it.</p></div>
          </div>
        </section>

        <section className="section event-book-how" id="how-it-works">
          <div className="section-inner">
            <SectionKicker>THE EXPERIENCE</SectionKicker>
            <div className="section-heading"><h2>Before. During.<br /><em>And long after.</em></h2><p>A simple guest journey, with a keepsake that continues to matter when the event is over.</p></div>
            <div className="event-book-steps">{steps.map(([n, title, copy]) => <article className="event-book-step" key={n}><span>{n}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
          </div>
        </section>

        <section className="section event-book-uses">
          <div className="section-inner">
            <SectionKicker>MADE FOR THE MOMENTS THAT MATTER</SectionKicker>
            <h2>One experience.<br /><em>Many ways to celebrate.</em></h2>
            <div className="event-book-use-grid">
              <article><span>01 / WEDDINGS</span><h3>The Wedding Memory Experience</h3><p>Bring the couple&apos;s professional photographs together with the candid moments captured by friends and family.</p></article>
              <article><span>02 / SCHOOLS</span><h3>The Matric Dance Digital Yearbook</h3><p>Create a collective event keepsake with memories contributed by the graduating class — one shared story of the evening.</p></article>
              <article><span>03 / CELEBRATIONS</span><h3>The Celebration Memory Book</h3><p>For birthdays, confirmations, anniversaries, graduations, family reunions and milestone occasions.</p></article>
              <article><span>04 / BUSINESS</span><h3>The Corporate Event Collection</h3><p>A branded memory space for team events, conferences, launches and company celebrations.</p></article>
            </div>
          </div>
        </section>

        <section className="section event-book-love-journey" id="love-journey">
          <div className="section-inner event-book-love-journey-grid">
            <div className="event-book-love-journey-copy">
              <SectionKicker>THE WEDDING LOVE JOURNEY</SectionKicker>
              <h2>The story of<br /><em>how they got here.</em></h2>
              <p className="event-book-love-journey-lead">Celebrate the couple beyond the wedding day itself. Create a curated visual journey through their lives and love story — from childhood memories and first moments together to engagement celebrations and the days leading up to “I do.”</p>
              <p>Wedding parties can gather meaningful photographs from the couple, family and friends in a dedicated Love Journey collection, then bring those memories to life as a silent slideshow on venue screens during the reception. It becomes a heartfelt piece of visual entertainment while the DJ, musicians or event playlist provide the music.</p>
              <ul className="event-book-love-journey-list">
                <li>Childhood and growing-up memories of the couple</li>
                <li>Relationship milestones and favourite moments together</li>
                <li>Engagement photos and engagement-party memories</li>
                <li>Pre-wedding celebrations and family contributions</li>
                <li>A curated, silent reception slideshow with elegant transitions</li>
              </ul>
              <p className="event-book-love-journey-note">The final downloadable digital album remains a collection of approved photo and video assets organised for keepsake access — not a slideshow video. Soundtrack functionality is not included in this feature.</p>
            </div>
            <div className="event-book-love-journey-visual" aria-label="Illustrative wedding love journey photo timeline">
              <div className="event-book-love-journey-visual-kicker">A LOVE STORY IN MOMENTS</div>
              <div className="event-book-love-journey-timeline">
                <article><span>CHAPTER 01</span><strong>Once upon a time</strong><small>Childhood · family · beginnings</small></article>
                <article><span>CHAPTER 02</span><strong>When paths crossed</strong><small>First moments · growing together</small></article>
                <article><span>CHAPTER 03</span><strong>The promise</strong><small>Engagement · celebrations</small></article>
                <article><span>CHAPTER 04</span><strong>And now, forever</strong><small>The wedding day · shared joy</small></article>
              </div>
              <div className="event-book-love-journey-visual-footer">CURATED MEMORIES / SILENT RECEPTION DISPLAY</div>
            </div>
          </div>
        </section>

        <section className="section event-book-feature">
          <div className="section-inner event-book-feature-grid">
            <div><SectionKicker>THE PREMIUM ADD-ON</SectionKicker><h2>Bring the memories<br /><em>onto the big screen.</em></h2><p className="event-book-feature-lead">The Live Memory Wall is an optional event-screen experience: selected, approved guest submissions can be displayed as a slideshow during the celebration.</p><p>Screen availability, moderation, connectivity and event-day support are scoped with each booking. This feature is offered only once the event&apos;s display workflow has been confirmed.</p></div>
            <div className="event-book-screen" aria-label="Illustrative Live Memory Wall preview"><div className="event-book-screen-top"><span>THE EVENT BOOK</span><span>LIVE MEMORY WALL / CONCEPT</span></div><div className="event-book-screen-collage"><div className="memory-tile memory-tile--a">A DAY<br />TO REMEMBER</div><div className="memory-tile memory-tile--b">TOGETHER</div><div className="memory-tile memory-tile--c">OUR PEOPLE</div></div><div className="event-book-screen-bottom">YOUR MOMENTS. ONE SHARED STORY.</div></div>
          </div>
        </section>

        <section className="section event-book-pricing" id="packages">
          <div className="section-inner">
            <SectionKicker>INTRODUCTORY PACKAGES</SectionKicker>
            <div className="section-heading"><h2>Choose the experience<br /><em>that fits your event.</em></h2><p>Starting prices for South African events. A final quote is confirmed after we understand the event size, content, hosting period and support required.</p></div>
            <div className="event-book-package-grid">{packages.map((p, i) => <article className={`event-book-package${i === 2 ? " event-book-package--featured" : ""}${i === 0 ? " event-book-package--seasonal" : ""}`} key={p.name}>
                {<div className="event-book-seasonal-banner"><span className="event-book-christmas-bow" aria-hidden="true"><span className="event-book-bow-loop event-book-bow-loop--left" /><span className="event-book-bow-loop event-book-bow-loop--right" /><span className="event-book-bow-knot" /></span><span className="event-book-seasonal-kicker">✦ CHRISTMAS &amp; NEW YEAR SPECIAL ✦</span><span className="event-book-seasonal-script">A little festive magic</span><span className="event-book-seasonal-caption">LIMITED-TIME INTRODUCTORY OFFER</span></div>}
                
                <span className="event-book-package-note">{p.note}</span>
                <h3>{p.name}</h3>
                <div className="event-book-package-specs"><span>{p.allowance}</span><span>{p.storage}</span><span>{p.hosting}</span><span>50 MB maximum per file</span></div>
                {p.seasonalPrice ? <div className="event-book-price-comparison"><div className="event-book-price-original"><span>ORIGINAL PRICE</span><del>{p.price}</del></div><div className="event-book-price-discounted"><span>DISCOUNTED PRICE</span><strong>{p.seasonalPrice}</strong></div><span className="event-book-price-saving">YOU SAVE R500</span></div> : <strong>{p.price}</strong>}
                <ul>{p.items.map(item => <li key={item}>{item}</li>)}</ul>
                <Link href="/contact?service=Event%20Memory%20Experience">ENQUIRE ABOUT THIS PACKAGE ↗</Link>
              </article>)}</div>
            <div className="event-book-pricing-note"><p>Every package includes moderation before content appears in the public gallery or final keepsake. Photos and videos both count toward the asset allowance. Pending and rejected submissions count toward the upload and storage limits; this protects the event allocation while moderation is in progress. Uploads pause automatically when an event reaches its package limit.</p><p>After moderation is complete, the final digital album is prepared from approved assets only: original-quality photos and videos organised into their event albums, an event index, contributor credits where available, and an offline slideshow package. The complete collection is supplied as one downloadable ZIP. The final ZIP download link remains available for 30 days after it is generated. Event-page hosting runs from the event date. Extended hosting, archive retention, extra assets and storage can be quoted separately.</p><p>Prices are indicative introductory rates, not a fixed quote. Print production, travel, on-site staffing, large-volume video storage and specialist integrations may be quoted separately. Schools &amp; Corporate packages are custom-scoped.</p></div>
          </div>
        </section>

        <section className="section event-book-partners">
          <div className="section-inner event-book-partner-grid"><div><SectionKicker>FOR EVENT PROFESSIONALS</SectionKicker><h2>Make it part of<br /><em>your package.</em></h2><p>Wedding planners, photographers, videographers, venues and event organisers can offer The Event Book as an optional upgrade or premium package inclusion. Summit Leads handles the agreed digital setup and delivery; partners can work with us through referral or wholesale arrangements.</p></div><div className="event-book-partner-list"><span>WEDDING PLANNERS</span><span>PHOTOGRAPHERS & VIDEOGRAPHERS</span><span>WEDDING & EVENT VENUES</span><span>SCHOOLS & MATRIC COMMITTEES</span><span>CORPORATE EVENT TEAMS</span><Link className="button button--outline" href="/contact?service=Event%20Memory%20Experience">DISCUSS A PARTNERSHIP ↗</Link></div></div>
        </section>

        <section className="section event-book-demo">
          <div className="section-inner event-book-demo-inner">
            <div>
              <SectionKicker>THE GRAND BALLROOM / WEDDING EXPERIENCE</SectionKicker>
              <h2>Amelia &amp; James.<br /><em>A day to remember.</em></h2>
              <p>Step inside one complete, cinematic wedding experience and discover how your own Event Book can bring every guest photograph, message and memory together.</p>
            </div>
            <Link className="button button--primary" href="/services/event-experiences/concepts/grand-celebration">EXPLORE THE WEDDING EXPERIENCE ↗</Link>
          </div>
        </section>

        <section className="section event-book-quote">
          <div className="section-inner event-book-quote-inner"><SectionKicker>LET&apos;S CREATE SOMETHING PEOPLE KEEP</SectionKicker><h2>What are you<br /><em>celebrating?</em></h2><p>Tell us a little about your event. We&apos;ll come back with a recommended package and a clear scope.</p>
            <form className="event-book-quick-form" onSubmit={(e) => { e.preventDefault(); window.location.href = "/contact?service=Event%20Memory%20Experience&message=" + encodeURIComponent(message + "\nEvent type: " + eventType + "\nEstimated guests: " + guestCount); }}>
              <label>Event type<select value={eventType} onChange={e => setEventType(e.target.value)}><option>Wedding</option><option>Matric dance / school event</option><option>Birthday or private celebration</option><option>Corporate event</option><option>Other</option></select></label>
              <label>Estimated guests<select value={guestCount} onChange={e => setGuestCount(e.target.value)}><option>Under 50 guests</option><option>50–150 guests</option><option>150–300 guests</option><option>300–600 guests</option><option>600+ guests</option></select></label>
              <label className="event-book-quick-message">Anything we should know? <textarea value={message} onChange={e => setMessage(e.target.value)} rows={3} placeholder="Event date, venue, ideas or questions (optional)" /></label>
              <button className="button button--primary" type="submit">START YOUR ENQUIRY ↗</button>
            </form>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
