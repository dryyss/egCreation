"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { models, type ModelCategory } from "@/lib/site";

const FILTERS: { id: ModelCategory; label: string }[] = [
  { id: "hommes", label: "Hommes" },
  { id: "femmes", label: "Femmes" },
  { id: "ceremonie", label: "Cérémonie" },
];

export function ModelsGrid() {
  const [filter, setFilter] = useState<ModelCategory>("hommes");
  const shown = models.filter((m) => m.categories.includes(filter));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-4xl leading-[1.1] sm:text-[46px]">Les modèles de la maison</h2>
        <div className="flex flex-wrap gap-3" role="group" aria-label="Filtrer les modèles">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`btn ${filter === f.id ? "btn-ink" : "btn-outline"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((m) => (
          <li key={m.slug} className="flex flex-col bg-white">
            <div className="relative aspect-[4/3] bg-white">
              <Image src={m.image} alt={m.alt} fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-contain" />
            </div>
            <div className="flex flex-1 flex-col gap-2 border-t border-rule p-5">
              <h3 className="text-[26px] leading-tight">{m.name}</h3>
              <p className="text-slate">{m.detail}</p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                <span className="text-[17px] font-medium">Prix selon tissu</span>
                <Link href={`/?modele=${m.slug}#rdv`} className="link py-3">
                  Demander ce modèle
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
