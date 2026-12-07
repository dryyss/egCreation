"use client";

import { useEffect, useRef, useState } from "react";

/** Vidéo muette en boucle. Elle ne démarre pas seule si le visiteur a demandé moins d'animations. */
export function FabricVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.play().catch(() => {});
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  return (
    <div className="relative mx-auto w-full max-w-[480px] pr-3 sm:pr-4">
      <div aria-hidden="true" className="absolute top-3 right-0 bottom-0 left-3 border border-gold sm:top-4 sm:left-4" />
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="metadata"
        poster="/videos/tissus-deperlants.jpg"
        aria-label="De l'eau versée sur plusieurs tissus de costume : elle perle et glisse sans les mouiller"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="relative aspect-[3/4] w-full bg-panel object-cover shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
      >
        <source src="/videos/tissus-deperlants.mp4" type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        className="absolute bottom-3 left-3 min-h-11 bg-ink/85 px-4 text-[13px] font-medium tracking-[0.16em] text-white uppercase hover:bg-ink"
      >
        {playing ? "Pause" : "Lire la vidéo"}
      </button>
    </div>
  );
}
