"use client";

import { useEffect } from "react";

/**
 * Fait apparaître en douceur les éléments marqués data-reveal quand ils entrent à l'écran.
 * Sans JavaScript ou avec « réduire les animations », tout reste simplement visible.
 */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const items = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
    // Ce qui est déjà à l'écran au chargement ne clignote pas.
    for (const el of items) if (el.getBoundingClientRect().top < window.innerHeight) el.dataset.shown = "";
    root.classList.add("reveal-on");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.shown = "";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const el of items) if (!("shown" in el.dataset)) observer.observe(el);
    return () => {
      observer.disconnect();
      root.classList.remove("reveal-on");
    };
  }, []);
  return null;
}
