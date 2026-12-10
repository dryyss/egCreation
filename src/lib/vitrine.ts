// Modèles et tarifs affichés sur le site, modifiables depuis /gestion/modeles et /gestion/tarifs.
// Tant que la base est vide, le site affiche les valeurs d'origine de site.ts.
import type { Design } from "@prisma/client";
import { db } from "@/lib/db";
import { models, tarifsRetouches, tarifsSurMesure, type Model, type ModelCategory, type Tarif } from "@/lib/site";

export type PriceGroup = { title: string; rows: Tarif[] };

/** Adresse de l'image d'un modèle ; la date de modification change l'adresse quand la photo change. */
export function designImage(d: Pick<Design, "slug" | "image" | "photoType" | "updatedAt">): string {
  if (d.photoType) return `/api/modeles/${d.slug}/${d.updatedAt.getTime()}`;
  return d.image ?? "/images/univers/detail-rayure-manche.jpg";
}

const publicFields = {
  slug: true,
  name: true,
  detail: true,
  categories: true,
  image: true,
  photoType: true,
  alt: true,
  updatedAt: true,
} as const;

/** Modèles en ligne, dans l'ordre choisi par le tailleur. */
export async function getModels(): Promise<Model[]> {
  const rows = await db.design.findMany({ where: { online: true }, orderBy: { sortOrder: "asc" }, select: publicFields });
  if (rows.length === 0 && (await db.design.count()) === 0) return models;
  return rows.map((d) => ({
    slug: d.slug,
    name: d.name,
    detail: d.detail,
    categories: d.categories.split(",").filter(Boolean) as ModelCategory[],
    image: designImage(d),
    alt: d.alt,
  }));
}

/** Grilles de tarifs : le sur-mesure, puis les rubriques de retouches dans l'ordre. */
export async function getPrices(): Promise<{ surMesure: Tarif[]; retouches: PriceGroup[] }> {
  const rows = await db.priceItem.findMany({ orderBy: { sortOrder: "asc" } });
  if (rows.length === 0) return { surMesure: tarifsSurMesure, retouches: tarifsRetouches };
  const retouches: PriceGroup[] = [];
  for (const r of rows.filter((r) => r.grid === "retouches")) {
    let group = retouches.find((g) => g.title === r.group);
    if (!group) retouches.push((group = { title: r.group, rows: [] }));
    group.rows.push({ label: r.label, price: r.price });
  }
  return {
    surMesure: rows.filter((r) => r.grid === "sur-mesure").map((r) => ({ label: r.label, price: r.price })),
    retouches,
  };
}

/** Recopie en base les modèles et tarifs d'origine, la première fois que le tailleur ouvre la gestion. */
export async function seedVitrine() {
  if ((await db.design.count()) === 0) {
    await db.design.createMany({
      skipDuplicates: true,
      data: models.map((m, i) => ({
        slug: m.slug,
        name: m.name,
        detail: m.detail,
        categories: m.categories.join(","),
        image: m.image,
        alt: m.alt,
        sortOrder: i * 10,
      })),
    });
  }
  if ((await db.priceItem.count()) === 0) {
    const rows = [
      ...tarifsSurMesure.map((t) => ({ grid: "sur-mesure", group: "", ...t })),
      ...tarifsRetouches.flatMap((g) => g.rows.map((t) => ({ grid: "retouches", group: g.title, ...t }))),
    ];
    await db.priceItem.createMany({ skipDuplicates: true, data: rows.map((r, i) => ({ ...r, sortOrder: i * 10 })) });
  }
}
