"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth0";
import { PUBLIC_NEEDS, PLACES } from "@/lib/constants";
import { BOOKING_SLOTS } from "@/lib/site";
import { isoDay, parisDate } from "@/lib/format";
import { notifyAtelierOfRequest } from "@/lib/messages";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS_AHEAD = 90;

/** Un jour réservable : du lundi au vendredi, à partir de demain, dans les 90 jours. */
function bookableDay(day: string): boolean {
  if (!DAY.test(day)) return false;
  const noon = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(noon.getTime()) || [0, 6].includes(noon.getUTCDay())) return false;
  const today = isoDay(new Date());
  const last = isoDay(new Date(Date.now() + MAX_DAYS_AHEAD * 86_400_000));
  return day > today && day <= last;
}

/** Créneaux déjà pris un jour donné, au format "HH:MM". */
export async function takenSlots(day: string): Promise<string[]> {
  if (!bookableDay(day)) return [...BOOKING_SLOTS];
  const taken = await db.appointment.findMany({
    where: {
      startsAt: { gte: parisDate(day, "00:00"), lte: parisDate(day, "23:59") },
      status: { not: "annule" },
    },
    select: { startsAt: true, durationMin: true },
  });
  return BOOKING_SLOTS.filter((slot) => {
    const start = parisDate(day, slot).getTime();
    const end = start + 30 * 60_000;
    return taken.some((a) => a.startsAt.getTime() < end && a.startsAt.getTime() + a.durationMin * 60_000 > start);
  });
}

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)
    .optional();

const schema = z
  .object({
    need: z.enum(PUBLIC_NEEDS as [string, ...string[]], "Choisissez votre besoin."),
    place: z.enum(Object.keys(PLACES) as [string, ...string[]], "Choisissez le lieu du rendez-vous."),
    day: z.string().refine(bookableDay, "Choisissez un jour du lundi au vendredi, à partir de demain."),
    time: z.enum(BOOKING_SLOTS, "Choisissez une heure."),
    name: z.string().trim().min(2, "Indiquez votre nom.").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s.()-]{9,20}$/, "Indiquez un numéro de téléphone valide."),
    email: z.union([z.literal(""), z.email("Cette adresse e-mail n'est pas valide.")]),
    address: optional(200),
    message: optional(1000),
    profil: optional(3000),
    creationId: optional(40),
    consent: z.literal("on", "Merci de cocher la case pour que nous puissions vous rappeler."),
  })
  .refine((v) => v.place !== "domicile" || v.address, {
    path: ["address"],
    message: "Indiquez l'adresse où le tailleur doit se déplacer.",
  });

export type BookingState =
  | { status: "idle" }
  | { status: "error"; message?: string; errors: Record<string, string>; values: Record<string, string> }
  | { status: "done"; when: string; place: string };

export async function bookAppointment(_prev: BookingState, form: FormData): Promise<BookingState> {
  const values = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  // Champ invisible : seul un robot le remplit. On répond comme si tout allait bien.
  if (values.website) return { status: "done", when: "", place: "" };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: "error", errors, values };
  }
  const v = parsed.data;
  if ((await takenSlots(v.day)).includes(v.time)) {
    return { status: "error", errors: { time: "Ce créneau vient d'être pris. Choisissez-en un autre." }, values };
  }

  // Une création n'est jointe que si elle appartient au client connecté.
  let creation: string | undefined;
  if (v.creationId) {
    const customer = await getCustomer();
    const found = customer && (await db.creation.findFirst({ where: { id: v.creationId, userSub: customer.sub } }));
    if (found) creation = found.summary;
  }
  const attached = [creation, v.profil].filter(Boolean).join("\n\n") || undefined;

  const appointment = await db.appointment.create({
    data: {
      startsAt: parisDate(v.day, v.time),
      need: v.need,
      place: v.place,
      address: v.place === "domicile" ? v.address : undefined,
      name: v.name,
      phone: v.phone,
      email: v.email || undefined,
      message: v.message,
      creation: attached,
    },
  });
  await notifyAtelierOfRequest(appointment);

  const when = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${v.day}T12:00:00Z`),
  );
  return {
    status: "done",
    when: `${when} à ${v.time.replace(":", "h")}`,
    place: v.place === "domicile" ? "à votre domicile" : "à l'atelier",
  };
}
