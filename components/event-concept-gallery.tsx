"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { ConceptAlbumPreview } from "@/lib/event-book-concepts";

export function EventConceptGallery({ albums }: { albums: ConceptAlbumPreview[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((current) => current === null ? null : (current + 1) % albums.length);
      if (event.key === "ArrowLeft") setActiveIndex((current) => current === null ? null : (current - 1 + albums.length) % albums.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, albums.length]);

  useEffect(() => {
    if (activeIndex === null) triggerRef.current?.focus();
  }, [activeIndex]);

  const active = activeIndex === null ? null : albums[activeIndex];

  return <>
    <div className="concept-album-grid">
      {albums.map((album, index) => <article className="concept-album-card" key={album.title}>
        <button className="concept-album-image" type="button" onClick={(event) => { triggerRef.current = event.currentTarget; setActiveIndex(index); }} aria-label={`Open ${album.title} image preview`}>
          <Image src={album.cover} alt={album.alt} width={1200} height={900} unoptimized loading={index < 3 ? "eager" : "lazy"} sizes="(max-width: 640px) 50vw, (max-width: 900px) 50vw, 25vw" />
          <span className="concept-album-open" aria-hidden="true">↗</span>
        </button>
        <div className="concept-album-info">
          <div><span className="concept-album-contributor">{album.contributor}</span><h3>{album.title}</h3></div>
          <span className="concept-album-count">{album.photoCount} PHOTOS<br />{album.videoCount} FILMS</span>
          <p>{album.description}</p>
        </div>
      </article>)}
    </div>
    {active ? <div className="concept-lightbox" role="dialog" aria-modal="true" aria-label={`${active.title} preview`} onClick={(event) => { if (event.target === event.currentTarget) setActiveIndex(null); }}>
      <button className="concept-lightbox-close" type="button" onClick={() => setActiveIndex(null)} aria-label="Close image preview">×</button>
      <button className="concept-lightbox-nav concept-lightbox-nav--previous" type="button" onClick={() => setActiveIndex((activeIndex! - 1 + albums.length) % albums.length)} aria-label="Previous album image">←</button>
      <figure>
        <Image src={active.cover} alt={active.alt} width={1600} height={1067} unoptimized sizes="(max-width: 640px) 85vw, 75vw" />
        <figcaption><span>{active.contributor}</span><strong>{active.title}</strong><small>{active.photoCount} photos · {active.videoCount} films · illustrative preview</small></figcaption>
      </figure>
      <button className="concept-lightbox-nav concept-lightbox-nav--next" type="button" onClick={() => setActiveIndex((activeIndex! + 1) % albums.length)} aria-label="Next album image">→</button>
    </div> : null}
  </>;
}
