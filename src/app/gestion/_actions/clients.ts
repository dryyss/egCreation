"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { MEASUREMENTS, type MeasurementKey } from "@/lib/constants";
import { db } from "@/lib/db";
import { isoDay, parisDate } from "@/lib/format";
import type { FormState } from "@/components/gestion/util";
import {
  formValues,
  id,
  invalid,
  optionalDay,
  optionalEmail,
  optionalId,
  optionalText,
  refreshGestion,
  requiredText,
} from "./shared";

const clientSchema = z.object({
  id: optionalId,
  firstName: requiredText("Indiquez le prénom", 80),
  lastName: requiredText("Indiquez le nom", 80),
  email: optionalEmail,
  phone: optionalText(40),
  address: optionalText(300),
  notes: optionalText(2000),
});

/** Crée la fiche (sans `id`) ou met à jour ses coordonnées. */
export async function saveClient(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = clientSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: clientId, ...data } = parsed.data;

  if (!clientId) {
    const created = await db.client.create({ data });
    refreshGestion();
    redirect(`/gestion/clients/${created.id}`);
  }

  const { count } = await db.client.updateMany({ where: { id: clientId }, data });
  if (count === 0) return { message: "Cette fiche n'existe plus.", values };
  refreshGestion();
  return { ok: true, message: "Coordonnées enregistrées." };
}

const KEYS = Object.keys(MEASUREMENTS) as MeasurementKey[];
const CM = /^\d{1,3}([.,]\d{1,2})?$/;
const toCm = (s: string) => Number(s.replace(",", "."));
const cm = z
  .string()
  .trim()
  .refine((s) => s === "" || (CM.test(s) && toCm(s) > 0 && toCm(s) <= 300), "Entre 1 et 300 cm");

const measurementsSchema = z.object({
  id,
  measuredDay: optionalDay,
  ...(Object.fromEntries(KEYS.map((k) => [k, cm])) as Record<MeasurementKey, typeof cm>),
});

export async function saveMeasurements(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = measurementsSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const measurements: Partial<Record<MeasurementKey, number>> = {};
  for (const key of KEYS) {
    const raw = parsed.data[key];
    if (raw !== "") measurements[key] = toCm(raw);
  }
  const any = Object.keys(measurements).length > 0;
  const measuredDay = parsed.data.measuredDay || isoDay(new Date());

  const { count } = await db.client.updateMany({
    where: { id: parsed.data.id },
    data: {
      measurements: any ? JSON.stringify(measurements) : null,
      measuredAt: any ? parisDate(measuredDay, "12:00") : null,
    },
  });
  if (count === 0) return { message: "Cette fiche n'existe plus.", values };
  refreshGestion();
  return { ok: true, message: "Mesures enregistrées." };
}

const deleteSchema = z.object({
  id,
  confirm: z.literal("on", "Cochez la case pour confirmer la suppression."),
});

/**
 * Droit à l'effacement (RGPD) : supprime la fiche, ses mesures, ses commandes (cascade du schéma)
 * et ses rendez-vous. Les retouches restent dans l'historique de l'atelier, mais sans nom ni téléphone.
 */
export async function deleteClient(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = deleteSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const clientId = parsed.data.id;

  const client = await db.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return { message: "Cette fiche n'existe plus." };

  await db.$transaction([
    db.appointment.deleteMany({ where: { clientId } }),
    db.alteration.updateMany({ where: { clientId }, data: { clientName: "Client supprimé", phone: null } }),
    db.client.delete({ where: { id: clientId } }),
  ]);
  refreshGestion();
  redirect("/gestion/clients?supprime=1");
}
