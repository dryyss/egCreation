"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { ALTERATION_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { parisDate } from "@/lib/format";
import type { FormState } from "@/components/gestion/util";
import {
  cents,
  choice,
  fieldError,
  formValues,
  id,
  invalid,
  optionalDay,
  optionalId,
  optionalText,
  refreshGestion,
  requiredText,
} from "./shared";

const createSchema = z.object({
  clientId: optionalId,
  clientName: optionalText(120),
  phone: optionalText(40),
  garment: requiredText("Indiquez le vêtement", 120),
  work: requiredText("Décrivez le travail à faire", 500),
  price: cents,
  dueDay: optionalDay,
});

export async function createAlteration(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = createSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const data = parsed.data;

  const client = data.clientId ? await db.client.findUnique({ where: { id: data.clientId } }) : null;
  if (data.clientId && !client) return fieldError(values, "clientId", "Ce client n'existe plus.");
  const clientName = data.clientName ?? (client ? `${client.firstName} ${client.lastName}` : null);
  if (!clientName) return fieldError(values, "clientName", "Indiquez un nom, ou choisissez un client existant.");

  await db.alteration.create({
    data: {
      clientId: client?.id ?? null,
      clientName,
      phone: data.phone ?? client?.phone ?? null,
      garment: data.garment,
      work: data.work,
      priceCents: data.price,
      dueAt: data.dueDay ? parisDate(data.dueDay, "12:00") : null,
    },
  });
  refreshGestion();
  redirect("/gestion/retouches");
}

const statusSchema = z.object({ id, status: choice(ALTERATION_STATUS) });

export async function setAlterationStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = statusSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.alteration.updateMany({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });
  if (count === 0) return { message: "Cette retouche n'existe plus." };
  refreshGestion();
  return { ok: true };
}

const paidSchema = z.object({ id });

export async function markAlterationPaid(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = paidSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.alteration.updateMany({ where: { id: parsed.data.id }, data: { paid: true } });
  if (count === 0) return { message: "Cette retouche n'existe plus." };
  refreshGestion();
  return { ok: true };
}
