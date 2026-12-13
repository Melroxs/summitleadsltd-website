import Image from "next/image";
import { notFound } from "next/navigation";
import { PrintBookButton } from "@/components/print-book-button";
import { getPublicEvent } from "@/lib/event-data";
import { eventThemeStyle, getEventTheme } from "@/lib/event-themes";
import "./book.css";

export const dynamic = "force-dynamic";

type Memory = {
  id: string;
  contributor_name: string | null;
  message: string | null;
  media_kind: "photo" | "video" | "message";
  media_url: string | null;
};

type BookResponse = {
  event: {
    event_name: string;
    event_date: string | null;
    venue: string | null;
    welcome_message: string | null;
    cover_url: string | null;
    theme_config: unknown;
  };
  memories: Memory[];
};

export default async function DigitalBookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicEvent<BookResponse>(slug);
  if (!data) notFound();
  const theme = getEventTheme(data.event.theme_config);

  return (
    <main
      className="digital-book"
      data-event-theme={theme.id}
      data-event-font={theme.fontStyle}
      style={eventThemeStyle(theme)}
    >
      <nav className="book-toolbar">
        <a href={`/e/${slug}`}>← EVENT GALLERY</a>
        <PrintBookButton />
      </nav>
      <section className="book-cover">
        {data.event.cover_url ? <Image src={data.event.cover_url} alt="Event cover" width={1600} height={1000} unoptimized sizes="100vw" /> : null}
        <span>THE EVENT BOOK</span>
        <h1>{data.event.event_name}</h1>
        <p>{[data.event.event_date, data.event.venue].filter(Boolean).join(" · ")}</p>
      </section>
      {data.event.welcome_message ? <section className="book-intro"><p>{data.event.welcome_message}</p></section> : null}
      <section className="book-memories">
        {data.memories.map((memory, index) => (
          <article className="book-memory" key={memory.id}>
            {memory.media_url && memory.media_kind === "photo" ? (
              <Image src={memory.media_url} alt="A shared event memory" width={1200} height={900} unoptimized sizes="(max-width: 760px) 100vw, 50vw" />
            ) : null}
            {memory.message ? <blockquote>{memory.message}</blockquote> : null}
            {memory.contributor_name ? <small>SHARED BY {memory.contributor_name}</small> : null}
            {memory.media_kind === "video" ? <p className="video-note">VIDEO MEMORY — OPEN THE LIVE GALLERY TO WATCH</p> : null}
            <span className="book-page-no">{String(index + 1).padStart(2, "0")}</span>
          </article>
        ))}
      </section>
      <footer className="book-end">THE MOMENTS THAT MATTER, KEPT TOGETHER.</footer>
    </main>
  );
}
