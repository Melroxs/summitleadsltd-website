import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { PrintBookButton } from "@/components/print-book-button";
import { getCommissionedEventDesignId } from "@/lib/event-themes";
import { getPublicEvent } from "@/lib/event-data";

type Memory = { id: string; contributor_name: string | null; message: string | null; media_kind: "photo" | "video" | "message"; media_url: string | null };
type BookResponse = { event: { event_name: string; event_date: string | null; venue: string | null; welcome_message: string | null; cover_url: string | null; theme_config: { id?: string; palette?: { background?: string; text?: string; accent?: string } } | null }; memories: Memory[] };

export const dynamic = "force-dynamic";
export default async function DigitalBookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicEvent<BookResponse>(slug);
  if (!data) notFound();
  const designId = getCommissionedEventDesignId(data.event.theme_config);
  const palette = data.event.theme_config?.palette || {};
  const background = palette.background || (designId === "grand-celebration" ? "#090d13" : "#faf7f1");
  const color = palette.text || (designId === "grand-celebration" ? "#f4eee3" : "#282523");
  return <main className={`digital-book${designId ? ` commissioned-book commissioned-book--${designId}` : ""}`} data-event-design={designId || undefined} style={{ background, color } as CSSProperties}>
    <nav className="book-toolbar"><a href={`/e/${slug}`}>← EVENT GALLERY</a><PrintBookButton /></nav>
    <section className="book-cover">{data.event.cover_url ? <img src={data.event.cover_url} alt="Event cover" /> : null}<span>THE EVENT BOOK</span><h1>{data.event.event_name}</h1><p>{[data.event.event_date, data.event.venue].filter(Boolean).join(" · ")}</p></section>
    {data.event.welcome_message ? <section className="book-intro"><p>{data.event.welcome_message}</p></section> : null}
    <section className="book-memories">{(data.memories || []).map((memory, index) => <article className="book-memory" key={memory.id}>{memory.media_url && memory.media_kind === "photo" ? <img src={memory.media_url} alt="A shared event memory" /> : null}{memory.message ? <blockquote>{memory.message}</blockquote> : null}{memory.contributor_name ? <small>SHARED BY {memory.contributor_name}</small> : null}{memory.media_kind === "video" ? <p className="video-note">VIDEO MEMORY — OPEN THE LIVE GALLERY TO WATCH</p> : null}<span className="book-page-no">{String(index + 1).padStart(2, "0")}</span></article>)}</section>
    <footer className="book-end">THE MOMENTS THAT MATTER, KEPT TOGETHER.</footer>
  </main>;
}
