import Image from "next/image";
import { notFound } from "next/navigation";
import { getPublicEvent } from "@/lib/event-data";
import { eventThemeStyle, getEventTheme } from "@/lib/event-themes";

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

type AlbumResponse = {
  event: { event_name: string; theme_config: unknown };
  album: Album | null;
  memories: Memory[];
};

export default async function ContributorAlbumPage({
  params,
}: {
  params: Promise<{ slug: string; albumId: string }>;
}) {
  const { slug, albumId } = await params;
  const data = await getPublicEvent<AlbumResponse>(slug, albumId);
  if (!data?.album) notFound();

  const theme = getEventTheme(data.event.theme_config);
  const album = data.album;

  return (
    <main
      className="event-public-page contributor-album-page"
      data-event-theme={theme.id}
      data-event-font={theme.fontStyle}
      style={eventThemeStyle(theme)}
    >
      <header className="event-public-top">
        <a href={`/e/${slug}`}>← {data.event.event_name}</a>
        <span>CONTRIBUTOR ALBUM</span>
      </header>
      <section className="contributor-album-hero">
        <span className="event-eyebrow">A PERSONAL COLLECTION WITHIN THE CELEBRATION</span>
        <p>{album.contributor_name}</p>
        <h1>{album.album_title}</h1>
        <span>{album.item_count} {album.item_count === 1 ? "APPROVED MEMORY" : "APPROVED MEMORIES"}</span>
      </section>
      <section className="event-gallery-section">
        {data.memories.length ? (
          <div className="event-memory-grid">
            {data.memories.map((memory) => (
              <article className="event-memory-card" key={memory.id}>
                {memory.media_url && memory.media_kind === "photo" ? (
                  <Image src={memory.media_url} alt={`Shared by ${album.contributor_name}`} width={1200} height={900} unoptimized loading="lazy" sizes="(max-width: 480px) 100vw, 33vw" />
                ) : null}
                {memory.media_url && memory.media_kind === "video" ? (
                  <video src={memory.media_url} controls playsInline preload="metadata" />
                ) : null}
                {memory.message ? <p>{memory.message}</p> : null}
                <span>SHARED BY {album.contributor_name.toUpperCase()}</span>
              </article>
            ))}
          </div>
        ) : (
          <div className="event-empty-gallery"><p>This album is waiting for approved contributions.</p></div>
        )}
      </section>
      <footer className="event-public-footer">
        <span>THE EVENT BOOK</span>
        <a href={`/e/${slug}`}>BACK TO ALL CONTRIBUTOR ALBUMS ↗</a>
      </footer>
    </main>
  );
}
