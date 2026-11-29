"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import type { FormState } from "@/components/gestion/util";
import { formValues, id, refreshGestion } from "./shared";

const schema = z.object({ id });

/** Le tailleur a rappelé le client : la création quitte la liste des créations reçues. */
export async function markCreationHandled(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = schema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  await db.creation.updateMany({
    where: { id: parsed.data.id, handledAt: null },
    data: { handledAt: new Date() },
  });
  refreshGestion();
  return { ok: true };
}
