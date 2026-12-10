"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import type { FormState } from "@/components/gestion/util";
import { MODEL_CATEGORIES, PRICE_GRIDS } from "@/lib/constants";
import { fieldError, formValues, id, invalid, requiredText } from "./shared";

const PHOTO_TYPES = ["image/webp", "image/jpeg", "image/png"];
const PHOTO_MAX = 1_500_000;

/** Le site entier lit les modèles et les tarifs : accueil, retouches, gestion. */
function refreshSite() {
  revalidatePath("/", "layout");
}

const designSchema = z.object({
  id: z.string().max(40),
  name: requiredText("Indiquez le nom du modèle", 80),
  detail: requiredText("Indiquez une ligne de description", 120),
  alt: requiredText("Décrivez la photo en quelques mots, pour les personnes qui ne la voient pas", 160),
});

/** Crée ou modifie un modèle. L'identifiant public (slug) est fixé à la création : les liens déjà partagés restent bons. */
export async function saveDesign(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = designSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: designId, ...fields } = parsed.data;

  const categories = Object.keys(MODEL_CATEGORIES).filter((c) => formData.get(`cat-${c}`) === "on");
  if (categories.length === 0) return fieldError(values, "categories", "Cochez au moins une collection");

  const file = formData.get("photo");
  const photo = file instanceof File && file.size > 0 ? file : null;
  if (photo && !PHOTO_TYPES.includes(photo.type)) return fieldError(values, "photo", "Photo JPEG, PNG ou WebP attendue");
  if (photo && photo.size > PHOTO_MAX) return fieldError(values, "photo", "Photo trop lourde, 1,5 Mo au maximum");
  const photoData = photo ? { photo: new Uint8Array(await photo.arrayBuffer()), photoType: photo.type } : {};

  const data = { ...fields, categories: categories.join(","), ...photoData };
  if (designId) {
    const { count } = await db.design.updateMany({ where: { id: designId }, data });
    if (count === 0) return { message: "Ce modèle n'existe plus.", values };
  } else {
    if (!photo) return fieldError(values, "photo", "Ajoutez une photo du modèle");
    const base = slugify(fields.name) || "modele";
    let slug = base;
    for (let n = 2; await db.design.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
    const last = await db.design.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
    await db.design.create({ data: { ...data, slug, sortOrder: (last?.sortOrder ?? 0) + 10 } });
  }
  refreshSite();
  redirect("/gestion/modeles");
}

const toggleSchema = z.object({ id, online: z.enum(["true", "false"]) });

export async function setDesignOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = toggleSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.design.updateMany({
    where: { id: parsed.data.id },
    data: { online: parsed.data.online === "true" },
  });
  if (count === 0) return { message: "Ce modèle n'existe plus." };
  refreshSite();
  return { ok: true };
}

const moveSchema = z.object({ id, direction: z.enum(["up", "down"]) });

/** Échange la place d'un modèle avec son voisin. */
export async function moveDesign(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = moveSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const all = await db.design.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true } });
  const i = all.findIndex((d) => d.id === parsed.data.id);
  const j = parsed.data.direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((d, n) => db.design.update({ where: { id: d.id }, data: { sortOrder: n * 10 } })));
  refreshSite();
  return { ok: true };
}

export async function deleteDesign(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ id }).safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  if (formData.get("confirm") !== "on") return { message: "Cochez la case pour confirmer la suppression." };
  await db.design.deleteMany({ where: { id: parsed.data.id } });
  refreshSite();
  redirect("/gestion/modeles");
}

const priceSchema = z.object({
  id: z.string().max(40),
  grid: z.enum(Object.keys(PRICE_GRIDS) as [keyof typeof PRICE_GRIDS]),
  group: z.string().trim().max(60, "60 caractères au maximum"),
  label: requiredText("Indiquez la prestation", 80),
  price: requiredText("Indiquez le prix, par exemple 15 € ou dès 590 €", 40),
});

/** Ajoute ou modifie une ligne de tarif. */
export async function savePrice(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = priceSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: priceId, grid, label, price } = parsed.data;
  const group = grid === "retouches" ? parsed.data.group : "";
  if (grid === "retouches" && !group) return fieldError(values, "group", "Indiquez la rubrique, par exemple Pantalons");

  const twin = await db.priceItem.findFirst({ where: { grid, group, label, NOT: { id: priceId || undefined } } });
  if (twin) return fieldError(values, "label", "Cette prestation figure déjà dans la rubrique");

  if (priceId) {
    const { count } = await db.priceItem.updateMany({ where: { id: priceId }, data: { group, label, price } });
    if (count === 0) return { message: "Cette ligne n'existe plus.", values };
  } else {
    // Nouvelle ligne : à la fin de sa rubrique, ou à la fin de la grille pour une nouvelle rubrique.
    const lastOf = (where: { grid: string; group?: string }) =>
      db.priceItem.findFirst({ where, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
    const last = (await lastOf({ grid, group })) ?? (await lastOf({ grid }));
    const after = last?.sortOrder ?? (grid === "retouches" ? 100_000 : 0);
    await db.priceItem.updateMany({ where: { sortOrder: { gt: after } }, data: { sortOrder: { increment: 10 } } });
    await db.priceItem.create({ data: { grid, group, label, price, sortOrder: after + 5 } });
  }
  refreshSite();
  return { ok: true, message: priceId ? "Tarif enregistré." : "Ligne ajoutée." };
}

export async function deletePrice(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ id }).safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  await db.priceItem.deleteMany({ where: { id: parsed.data.id } });
  refreshSite();
  return { ok: true };
}
