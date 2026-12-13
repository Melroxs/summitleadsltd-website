"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SectionKicker } from "@/components/section-kicker";

const packages = [
  { name: "Essential Memories", price: "R1,250", note: "For intimate celebrations", items: ["Personalised event landing page", "Unique guest QR code", "Guestbook and event information", "Shared digital gallery setup"] },
  { name: "Celebration Experience", price: "R2,500", note: "For weddings and milestone events", items: ["Everything in Essential", "Custom event styling and branding", "Digital invitation elements", "Expanded gallery and event content"] },
  { name: "Premium Event Experience", price: "R4,500", note: "For a more immersive event", items: ["Everything in Celebration", "Keepsake design", "Live Memory Wall planning", "Enhanced event support and coordination"] },
  { name: "Schools & Corporate", price: "From R5,500", note: "For larger guest communities", items: ["Custom-branded event experience", "Large-group guest access planning", "Submission moderation workflow", "Event-specific delivery plan"] },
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
              <Link className="text-link" href="/event-book/dashboard">ORGANISER LOGIN ↗</Link>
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
            <div className="event-book-package-grid">{packages.map((p, i) => <article className={i === 2 ? "event-book-package event-book-package--featured" : "event-book-package"} key={p.name}><span className="event-book-package-note">{p.note}</span><h3>{p.name}</h3><strong>{p.price}</strong><ul>{p.items.map(item => <li key={item}>{item}</li>)}</ul><Link href="/contact?service=Event%20Memory%20Experience">ENQUIRE ABOUT THIS PACKAGE ↗</Link></article>)}</div>
            <p className="event-book-pricing-note">Prices are indicative introductory rates, not a fixed quote. Print production, travel, on-site staffing, extended hosting, large-volume video storage and specialist integrations may be quoted separately. Upload limits, moderation arrangements, retention period and deliverables are agreed in writing before booking.</p>
          </div>
        </section>

        <section className="section event-book-partners">
          <div className="section-inner event-book-partner-grid"><div><SectionKicker>FOR EVENT PROFESSIONALS</SectionKicker><h2>Make it part of<br /><em>your package.</em></h2><p>Wedding planners, photographers, videographers, venues and event organisers can offer The Event Book as an optional upgrade or premium package inclusion. Summit Leads handles the agreed digital setup and delivery; partners can work with us through referral or wholesale arrangements.</p></div><div className="event-book-partner-list"><span>WEDDING PLANNERS</span><span>PHOTOGRAPHERS & VIDEOGRAPHERS</span><span>WEDDING & EVENT VENUES</span><span>SCHOOLS & MATRIC COMMITTEES</span><span>CORPORATE EVENT TEAMS</span><Link className="button button--outline" href="/contact?service=Event%20Memory%20Experience">DISCUSS A PARTNERSHIP ↗</Link></div></div>
        </section>

        <section className="section event-book-demo" id="wedding-directions">
          <div className="section-inner">
            <SectionKicker>THREE WEDDING DIRECTIONS</SectionKicker>
            <div className="section-heading"><h2>Different stories.<br /><em>Distinctive design.</em></h2><p>Explore three fictional design demonstrations created to show the range of visual storytelling available through The Event Book. Each commissioned event is designed individually by Summit Leads.</p></div>
            <div className="event-book-concept-grid">
              <Link className="event-book-concept-card event-book-concept-card--estate" href="/services/event-experiences/concepts/editorial-estate"><div className="event-book-concept-image"><img src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85" alt="Editorial Estate wedding design preview" loading="lazy" /></div><div className="event-book-concept-copy"><span>01 / EUROPEAN ESTATE EDITORIAL</span><h3>Editorial Estate</h3><p>Fine-art romance, heirloom details and the quiet elegance of a European country estate.</p><strong>EXPLORE THE DIRECTION ↗</strong></div></Link>
              <Link className="event-book-concept-card event-book-concept-card--atelier" href="/services/event-experiences/concepts/modern-atelier"><div className="event-book-concept-image"><img src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=85" alt="Modern Atelier wedding design preview" loading="lazy" /></div><div className="event-book-concept-copy"><span>02 / MEDITERRANEAN ARCHITECTURAL</span><h3>Modern Atelier</h3><p>Warm stone, sculptural spaces and confident contemporary composition.</p><strong>EXPLORE THE DIRECTION ↗</strong></div></Link>
              <Link className="event-book-concept-card event-book-concept-card--grand" href="/services/event-experiences/concepts/grand-celebration"><div className="event-book-concept-image"><img src="https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=85" alt="Grand Celebration wedding design preview" loading="lazy" /></div><div className="event-book-concept-copy"><span>03 / CINEMATIC BLACK TIE</span><h3>Grand Celebration</h3><p>Deep contrast, dramatic imagery and the atmosphere of an unforgettable evening.</p><strong>EXPLORE THE DIRECTION ↗</strong></div></Link>
            </div>
            <p className="event-book-concept-disclaimer">Fictional design demonstrations featuring Amelia & James. These previews are read-only and do not represent completed client work or a live upload workflow.</p>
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
