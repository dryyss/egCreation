// Outils communs aux server actions de /gestion (ce fichier n'est pas "use server").
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/gestion/util";

/** Champs texte du formulaire, tels que saisis. */
export function formValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData) if (typeof value === "string") out[key] = value;
  return out;
}

export function invalid(values: Record<string, string>, error: z.ZodError): FormState {
  return {
    message: "Certains champs sont à corriger.",
    errors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
    values,
  };
}

export function fieldError(values: Record<string, string>, field: string, message: string): FormState {
  return { message: "Certains champs sont à corriger.", errors: { [field]: [message] }, values };
}

/** Le tableau de bord résume tout : on rafraîchit l'ensemble de l'outil après chaque mutation. */
export function refreshGestion() {
  revalidatePath("/gestion", "layout");
}

const tooLong = (max: number) => `${max} caractères au maximum`;

export const requiredText = (message: string, max = 200) => z.string().trim().min(1, message).max(max, tooLong(max));

export const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, tooLong(max))
    .transform((s) => s || null);

export const id = z.string().min(1, "Identifiant manquant").max(40);
export const optionalId = z
  .string()
  .max(40)
  .transform((s) => s || null);

export const optionalEmail = z
  .string()
  .trim()
  .max(200, tooLong(200))
  .refine((s) => s === "" || z.email().safeParse(s).success, "Adresse e-mail invalide")
  .transform((s) => (s ? s.toLowerCase() : null));

function isRealDay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export const day = z.string().refine(isRealDay, "Date invalide");
export const optionalDay = z.string().refine((s) => s === "" || isRealDay(s), "Date invalide");
export const time = z.string().refine(isTime, "Heure invalide");
export const optionalTime = z.string().refine((s) => s === "" || isTime(s), "Heure invalide");

// Montants saisis en euros ("590" ou "59,50"), stockés en centimes entiers.
const MONEY = /^\d{1,6}([.,]\d{1,2})?$/;
const MONEY_MESSAGE = "Montant invalide, par exemple 590 ou 59,50";
const toCents = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);

export const cents = z.string().trim().regex(MONEY, MONEY_MESSAGE).transform(toCents);
export const optionalCents = z
  .string()
  .trim()
  .refine((s) => s === "" || MONEY.test(s), MONEY_MESSAGE)
  .transform((s) => (s === "" ? null : toCents(s)));

/** Valeur parmi les clés d'une table de libellés de constants.ts. */
export function choice<T extends string>(map: Record<T, string>) {
  return z.enum(Object.keys(map) as [T, ...T[]], "Choix invalide");
}
