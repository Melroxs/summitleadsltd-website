import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type Concept = { title: string; strapline: string; description: string; image: string; mood: string; palette: string; typography: string; composition: string };
const concepts: Record<string, Concept> = {
  "editorial-estate": {
    title: "The Editorial Estate", strapline: "A love story, told like an heirloom.",
    description: "A European fine-art wedding direction with the feeling of an invitation suite kept in a family archive. Quiet, romantic and intentionally timeless.",
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=85", mood: "European estate · fine-art editorial", palette: "Warm ivory, champagne, antique gold and muted olive", typography: "Expressive high-contrast serif with restrained supporting sans serif", composition: "Airy invitation framing, generous whitespace and full-bleed estate imagery",
  },
  "modern-atelier": {
    title: "The Modern Atelier", strapline: "A celebration shaped by design.",
    description: "A contemporary Mediterranean direction inspired by sculptural architecture, sun-warmed stone and considered negative space.",
    image: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1400&q=85", mood: "Mediterranean · architectural luxury", palette: "Warm white, limestone, taupe, espresso and bronze", typography: "Confident modern serif paired with a clean geometric sans serif", composition: "Asymmetric image-led layouts, strong grids and architectural section rhythm",
  },
  "grand-celebration": {
    title: "Grand Celebration", strapline: "An evening worth remembering.",
    description: "A cinematic black-tie direction with dramatic imagery, polished metallic details and the atmosphere of an elegant evening reception.",
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1400&q=85", mood: "Black tie · cinematic celebration", palette: "Midnight, ink, soft ivory and warm metallic gold", typography: "Dramatic editorial display type with precise, minimal supporting labels", composition: "Immersive hero moments, deep contrast and theatrical section transitions",
  },
};

export function generateStaticParams() { return Object.keys(concepts).map((concept) => ({ concept })); }
export async function generateMetadata({ params }: { params: Promise<{ concept: string }> }): Promise<Metadata> {
  const { concept } = await params;
  const item = concepts[concept];
  return { title: item ? `${item.title} | The Event Book` : "Wedding Concept | The Event Book", description: item?.description || "A fictional Event Book design demonstration." };
}

export default async function EventBookConceptPage({ params }: { params: Promise<{ concept: string }> }) {
  const { concept } = await params;
  const item = concepts[concept];
  if (!item) notFound();
  return <main className="event-concept-preview">
    <header><Link href="/services/event-experiences">SUMMIT LEADS <i>·</i> THE EVENT BOOK</Link><span>FICTIONAL DESIGN DEMONSTRATION</span></header>
    <section className="event-concept-preview-hero">
      <div className="event-concept-preview-copy"><span className="event-concept-eyebrow">WEDDING DIRECTION / 0{Object.keys(concepts).indexOf(concept) + 1}</span><p className="event-concept-script">{item.strapline}</p><h1>{item.title}</h1><p>{item.description}</p><div className="event-concept-meta"><span>AMELIA & JAMES</span><span>12 DECEMBER 2026</span><span>FICTIONAL COUPLE</span></div><Link className="event-concept-cta" href="/contact?service=Event%20Memory%20Experience">REQUEST A BESPOKE EXPERIENCE ↗</Link></div>
      <figure className="event-concept-image"><img src={item.image} alt={`${item.title} concept preview showing a fictional wedding experience`} /><figcaption>CONCEPT PREVIEW · STATIC DESIGN REFERENCE</figcaption></figure>
    </section>
    <section className="event-concept-details"><article><span>THE MOOD</span><p>{item.mood}</p></article><article><span>THE PALETTE</span><p>{item.palette}</p></article><article><span>THE TYPOGRAPHY</span><p>{item.typography}</p></article><article><span>THE COMPOSITION</span><p>{item.composition}</p></article></section>
    <aside className="event-concept-disclaimer"><strong>Design demonstration only.</strong> Amelia & James and the wedding date are fictional. This preview is read-only: it does not accept guest contributions, store files, or simulate organiser moderation. Every commissioned Event Book is designed and provisioned individually by Summit Leads.</aside>
    <footer><Link href="/services/event-experiences">← BACK TO THE EVENT BOOK</Link><Link href="/services/event-experiences/concepts/editorial-estate">EDITORIAL ESTATE</Link><Link href="/services/event-experiences/concepts/modern-atelier">MODERN ATELIER</Link><Link href="/services/event-experiences/concepts/grand-celebration">GRAND CELEBRATION</Link></footer>
  </main>;
}
