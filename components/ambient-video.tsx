"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

type AmbientVideoProps = {
  src: string;
  className: string;
  label: string;
};

export function AmbientVideo({ src, className, label }: AmbientVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (prefersReducedMotion !== false) {
      video.pause();
      return;
    }

    void video.play().catch(() => {});
  }, [prefersReducedMotion, src]);

  return (
    <video
      ref={videoRef}
      className={className}
      src={src}
      muted
      playsInline
      loop
      preload={prefersReducedMotion === true ? "none" : "metadata"}
      controls={prefersReducedMotion === true}
      aria-label={prefersReducedMotion === true ? label : undefined}
      aria-hidden={prefersReducedMotion === true ? undefined : true}
    />
  );
}
