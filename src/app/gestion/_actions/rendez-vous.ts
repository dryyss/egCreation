"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { NEEDS, PLACES } from "@/lib/constants";
import { db } from "@/lib/db";
import { hour, longDate, parisDate } from "@/lib/format";
import { sendConfirmation } from "@/lib/messages";
import type { FormState } from "@/components/gestion/util";
import {
  choice,
  day,
  fieldError,
  formValues,
  id,
  invalid,
  optionalEmail,
  optionalId,
  optionalText,
  refreshGestion,
  time,
} from "./shared";

const MAX_DURATION = 480;

type Finder = Pick<typeof db, "appointment">;

/** Premier rendez-vous qui chevauche le créneau, parmi les statuts donnés (par défaut : tous sauf annulés). */
async function findOverlap(
  tx: Finder,
  start: Date,
  durationMin: number,
  options: { excludeId?: string; statuses?: string[] } = {},
) {
  const end = new Date(start.getTime() + durationMin * 60_000);
  const near = await tx.appointment.findMany({
    where: {
      status: options.statuses ? { in: options.statuses } : { not: "annule" },
      id: options.excludeId ? { not: options.excludeId } : undefined,
      startsAt: { gt: new Date(start.getTime() - MAX_DURATION * 60_000), lt: end },
    },
    orderBy: { startsAt: "asc" },
  });
  return near.find((a) => a.startsAt.getTime() + a.durationMin * 60_000 > start.getTime()) ?? null;
}

function overlapMessage(a: { name: string; startsAt: Date; durationMin: number }): string {
  return `Ce créneau chevauche le rendez-vous de ${a.name}, ${longDate(a.startsAt)} à ${hour(a.startsAt)} (${a.durationMin} min). Choisissez une autre heure ou annulez ce rendez-vous d'abord.`;
}

const createSchema = z.object({
  day,
  time,
  durationMin: z.coerce
    .number("Durée invalide")
    .int("Durée invalide")
    .min(15, "15 minutes au minimum")
    .max(MAX_DURATION, "8 heures au maximum"),
  need: choice(NEEDS),
  place: choice(PLACES),
  address: optionalText(300),
  name: optionalText(120),
  phone: optionalText(40),
  email: optionalEmail,
  message: optionalText(1000),
  clientId: optionalId,
});

export async function createAppointment(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = createSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const data = parsed.data;

  const client = data.clientId ? await db.client.findUnique({ where: { id: data.clientId } }) : null;
  if (data.clientId && !client) return fieldError(values, "clientId", "Ce client n'existe plus.");

  // Avec un client existant, le nom et le téléphone peuvent être repris de sa fiche.
  const name = data.name ?? (client ? `${client.firstName} ${client.lastName}` : null);
  const phone = data.phone ?? client?.phone ?? null;
  if (!name) return fieldError(values, "name", "Indiquez un nom, ou choisissez un client existant.");
  if (!phone) return fieldError(values, "phone", "Indiquez un numéro de téléphone.");

  const address = data.place === "domicile" ? (data.address ?? client?.address ?? null) : null;
  if (data.place === "domicile" && !address) {
    return fieldError(values, "address", "Indiquez l'adresse du rendez-vous à domicile.");
  }

  const startsAt = parisDate(data.day, data.time);
  const clash = await db.$transaction(async (tx) => {
    const found = await findOverlap(tx, startsAt, data.durationMin);
    if (found) return found;
    await tx.appointment.create({
      data: {
        startsAt,
        durationMin: data.durationMin,
        need: data.need,
        place: data.place,
        address,
        name,
        phone,
        email: data.email ?? client?.email ?? null,
        message: data.message,
        status: "confirme", // saisi par le tailleur lui-même : rien à confirmer
        clientId: client?.id ?? null,
      },
    });
    return null;
  });
  if (clash) return fieldError(values, "time", overlapMessage(clash));

  refreshGestion();
  redirect("/gestion/rendez-vous");
}

const statusSchema = z.object({ id, status: z.enum(["confirme", "termine", "annule"], "Statut invalide") });

export async function setAppointmentStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = statusSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { id: appointmentId, status } = parsed.data;

  const appointment = await db.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment) return { message: "Ce rendez-vous n'existe plus." };

  if (status === "confirme") {
    // Plusieurs demandes peuvent viser le même créneau : on ne bloque que sur un rendez-vous déjà confirmé.
    const clash = await findOverlap(db, appointment.startsAt, appointment.durationMin, {
      excludeId: appointment.id,
      statuses: ["confirme"],
    });
    if (clash) return { message: overlapMessage(clash) };
  }

  await db.appointment.update({ where: { id: appointment.id }, data: { status } });
  refreshGestion();
  // La confirmation part au client dès que le tailleur valide la demande.
  if (status === "confirme" && appointment.status === "demande" && (await sendConfirmation(appointment))) {
    return { ok: true, message: "Confirmation envoyée au client par e-mail." };
  }
  return { ok: true };
}
