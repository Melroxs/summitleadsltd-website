import { notFound } from "next/navigation";
import { getEventTheme, eventThemeStyle } from "@/lib/event-themes";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Memory = {
  id: string;
  contributor_name: string | null;
  message: string | null;
  media_kind: "photo" | "video" | "message";
  created_at: string;
  media_url: string | null;
};
type Album = {
  id: string;
  contributor_name: string;
  album_title: string;
  item_count: number;
  cover_url: string | null;
};

export default async function ContributorAlbumPage({ params }: { params: Promise<{ slug: string; albumId: string }> }) {
  const { slug, albumId } = await params;
  const apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!apiUrl || !publicKey) notFound();

  let data: {
    event: { event_name: string; theme_config: unknown };
    album: Album | null;
    memories: Memory[];
  };
  try {
    const response = await fetch(
      `${apiUrl}/functions/v1/event-guest?slug=${encodeURIComponent(slug)}&album_id=${encodeURIComponent(albumId)}`,
      { headers: { apikey: publicKey }, cache: "no-store" },
    );
    if (!response.ok) notFound();
    data = await response.json();
  } catch {
    notFound();
  }

  if (!data.album) notFound();
  const theme = getEventTheme(data.event.theme_config);

  return (
    <main className="event-public-page contributor-album-page" data-event-theme={theme.id} data-event-font={theme.fontStyle} style={eventThemeStyle(theme)}>
      <header className="event-public-top"><a href={`/e/${slug}`}>← {data.event.event_name}</a><span>CONTRIBUTOR ALBUM</span></header>
      <section className="contributor-album-hero">
        <span className="event-eyebrow">A PERSONAL COLLECTION WITHIN THE CELEBRATION</span>
        <p>{data.album.contributor_name}</p>
        <h1>{data.album.album_title}</h1>
        <span>{data.album.item_count} {data.album.item_count === 1 ? "APPROVED MEMORY" : "APPROVED MEMORIES"}</span>
      </section>
      <section className="event-gallery-section">
        {data.memories.length ? <div className="event-memory-grid">
          {data.memories.map((memory) => <article className="event-memory-card" key={memory.id}>
            {memory.media_url && memory.media_kind === "photo" ? <img src={memory.media_url} alt={`Shared by ${data.album!.contributor_name}`} loading="lazy" /> : null}
            {memory.media_url && memory.media_kind === "video" ? <video src={memory.media_url} controls playsInline preload="metadata" /> : null}
            {memory.message ? <p>{memory.message}</p> : null}
            <span>SHARED BY {data.album!.contributor_name.toUpperCase()}</span>
          </article>)}
        </div> : <div className="event-empty-gallery"><p>This album is waiting for approved contributions.</p></div>}
      </section>
      <footer className="event-public-footer"><span>THE EVENT BOOK</span><a href={`/e/${slug}`}>BACK TO ALL CONTRIBUTOR ALBUMS ↗</a></footer>
    </main>
  );
}
