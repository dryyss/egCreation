"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SLIDES = [
  { src: "/images/univers/marie-costume-rouille.jpg", alt: "Un marié souriant en costume trois pièces rouille, réalisé par l'atelier" },
  { src: "/images/univers/tailleur-rouge-piano.jpg", alt: "Femme en tailleur rouge appuyée sur un piano" },
  { src: "/images/univers/mariage-veste-blanche.jpg", alt: "Un marié en veste de cérémonie blanche, au bras de la mariée" },
  { src: "/images/univers/smoking-assis.jpg", alt: "Homme en smoking bleu nuit, nœud papillon rouge" },
  { src: "/images/univers/costume-bleu-jardin.jpg", alt: "Un homme en costume bleu trois pièces dans un jardin" },
];
const DELAY = 4500;

export function HeroSlideshow() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), DELAY);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <div
      className="relative mx-auto w-full max-w-[440px] pr-3 sm:pr-4 lg:mr-0"
      role="group"
      aria-roledescription="diaporama"
      aria-label="Réalisations de l'atelier"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative">
      <div aria-hidden="true" className="absolute -right-3 -bottom-3 h-full w-full border border-gold/60 sm:-right-4 sm:-bottom-4" />
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-panel">
        {SLIDES.map((s, i) => (
          <Image
            key={s.src}
            src={s.src}
            alt={i === index ? s.alt : ""}
            aria-hidden={i !== index}
            fill
            priority={i === 0}
            sizes="(min-width: 1024px) 440px, 90vw"
            className={`object-cover transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
      </div>
      </div>
      <div className="relative mt-6 flex justify-center gap-1">
        {SLIDES.map((s, i) => (
          <button
            key={s.src}
            type="button"
            aria-label={`Photo ${i + 1} sur ${SLIDES.length}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="flex h-11 w-9 cursor-pointer items-center"
          >
            <span className={`h-px w-full transition-colors ${i === index ? "bg-gold" : "bg-edge"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
