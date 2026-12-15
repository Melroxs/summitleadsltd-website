"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";
import { eventThemeStyle, type EventTheme } from "@/lib/event-themes";

type Memory = {
  id: string;
  contributor_name: string | null;
  message: string | null;
  media_kind: "photo" | "video" | "message";
  media_url: string | null;
};

const PHOTO_MS = 7500;

export function EventSlideshow({
  eventName,
  slug,
  memories,
  theme,
}: {
  eventName: string;
  slug: string;
  memories: Memory[];
  theme: EventTheme;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [motionOverride, setMotionOverride] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const current = memories[index];
  const isVideo = Boolean(current?.media_url && current.media_kind === "video");
  const motionActive = !paused && (prefersReducedMotion === false || motionOverride);
  const toggleMotion = useCallback(() => {
    if (prefersReducedMotion !== false) {
      setPaused(false);
      setMotionOverride((active) => !active);
      return;
    }
    setPaused((currentlyPaused) => !currentlyPaused);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!motionActive || memories.length < 2 || isVideo) return;
    const timer = window.setTimeout(() => setIndex((currentIndex) => (currentIndex + 1) % memories.length), PHOTO_MS);
    return () => window.clearTimeout(timer);
  }, [motionActive, memories.length, index, isVideo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!motionActive) {
      video.pause();
      return;
    }
    void video.play().catch(() => {});
  }, [motionActive, index, isVideo]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" && memories.length) setIndex((currentIndex) => (currentIndex + 1) % memories.length);
      if (event.key === "ArrowLeft" && memories.length) setIndex((currentIndex) => (currentIndex - 1 + memories.length) % memories.length);
      if (event.key === " ") toggleMotion();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [memories.length, toggleMotion]);

  function advanceAfterVideo() {
    if (motionActive && memories.length > 1) setIndex((currentIndex) => (currentIndex + 1) % memories.length);
  }

  return (
    <main
      className="event-slideshow"
      data-event-theme={theme.id}
      data-event-font={theme.fontStyle}
      style={eventThemeStyle(theme)}
    >
      <header>
        <a href={`/e/${slug}`}>← EVENT GALLERY</a>
        <span>{eventName}</span>
        <button type="button" onClick={() => document.documentElement.requestFullscreen?.()}>FULL SCREEN ⛶</button>
      </header>
      {current ? (
        <section className="slide-stage" key={current.id}>
          {current.media_url && current.media_kind === "photo" ? (
            <Image src={current.media_url} alt="Shared wedding memory" width={1600} height={1200} unoptimized sizes="100vw" />
          ) : null}
          {current.media_url && current.media_kind === "video" ? (
            <video
              ref={videoRef}
              src={current.media_url}
              controls
              muted
              playsInline
              preload={prefersReducedMotion === true ? "none" : "auto"}
              aria-label="Event memory video"
              onEnded={advanceAfterVideo}
              onError={advanceAfterVideo}
            />
          ) : null}
          {current.message ? <blockquote>{current.message}</blockquote> : null}
          <div className="slide-credit">{current.contributor_name ? `SHARED BY ${current.contributor_name}` : "A SHARED MEMORY"}</div>
        </section>
      ) : (
        <section className="slide-empty">Approved memories will appear here once guests have contributed.</section>
      )}
      <footer>
        <button type="button" onClick={() => memories.length && setIndex((currentIndex) => (currentIndex - 1 + memories.length) % memories.length)}>← PREVIOUS</button>
        <span>{memories.length ? index + 1 : 0} / {memories.length}</span>
        <button type="button" onClick={toggleMotion}>{motionActive ? "PAUSE" : "PLAY"}</button>
        <button type="button" onClick={() => memories.length && setIndex((currentIndex) => (currentIndex + 1) % memories.length)}>NEXT →</button>
      </footer>
    </main>
  );
}
