"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { CUT_IDS } from "@/components/atelier/options";
import type { FormState } from "@/components/gestion/util";
import { formValues, id, invalid, optionalCents, optionalText, requiredText } from "./shared";

const styleSchema = z.object({
  id,
  name: requiredText("Indiquez le nom affiché sur le site", 80),
  description: optionalText(200),
  widthCm: z
    .string()
    .trim()
    .refine((s) => s === "" || /^\d{1,2}([.,]\d)?$/.test(s), "Largeur invalide, par exemple 8,9")
    .transform((s) => (s === "" ? null : Number(s.replace(",", ".")))),
  supplement: optionalCents,
});

/** Nom, description, largeur, supplément et coupes compatibles d'un style. La référence fournisseur ne se modifie pas. */
export async function saveStyle(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = styleSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: styleId, supplement, ...fields } = parsed.data;
  // Cases cochées : une par coupe compatible.
  const compatible = CUT_IDS.filter((cut) => formData.get(`cut-${cut}`) === "on").join(",");

  const { count } = await db.style.updateMany({
    where: { id: styleId },
    data: { ...fields, supplementCents: supplement, compatible },
  });
  if (count === 0) return { message: "Ce style n'existe plus.", values };
  revalidatePath("/", "layout");
  redirect("/gestion/styles");
}

const toggleSchema = z.object({ id, online: z.enum(["true", "false"]) });

export async function setStyleOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = toggleSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.style.updateMany({
    where: { id: parsed.data.id },
    data: { online: parsed.data.online === "true" },
  });
  if (count === 0) return { message: "Ce style n'existe plus." };
  revalidatePath("/", "layout");
  return { ok: true };
}
