"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { FABRIC_FAMILIES, FABRIC_PATTERNS } from "@/lib/constants";
import { db } from "@/lib/db";
import type { FormState } from "@/components/gestion/util";
import { choice, formValues, id, invalid, optionalId, requiredText } from "./shared";

const note = z.coerce.number("Note de 1 à 5").int("Note de 1 à 5").min(1, "Note de 1 à 5").max(5, "Note de 1 à 5");

const fabricSchema = z.object({
  id: optionalId,
  name: requiredText("Indiquez le nom du tissu", 80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
  pattern: choice(FABRIC_PATTERNS),
  family: choice(FABRIC_FAMILIES),
  gamme: requiredText("Indiquez la gamme, par exemple Super 120", 60),
  formal: note,
  light: note,
  bold: note,
});

/** Le catalogue alimente l'atelier de création du site : on rafraîchit aussi les pages publiques. */
function refreshEverywhere() {
  revalidatePath("/", "layout");
}

export async function saveFabric(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = fabricSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: fabricId, ...data } = parsed.data;

  if (fabricId) {
    const { count } = await db.fabric.updateMany({ where: { id: fabricId }, data });
    if (count === 0) return { message: "Ce tissu n'existe plus.", values };
  } else {
    const last = await db.fabric.aggregate({ _max: { sortOrder: true } });
    await db.fabric.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
  }
  refreshEverywhere();
  redirect("/gestion/tissus");
}

const toggleSchema = z.object({ id, online: z.enum(["true", "false"]) });

export async function setFabricOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = toggleSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.fabric.updateMany({
    where: { id: parsed.data.id },
    data: { online: parsed.data.online === "true" },
  });
  if (count === 0) return { message: "Ce tissu n'existe plus." };
  refreshEverywhere();
  return { ok: true };
}
