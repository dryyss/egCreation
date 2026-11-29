"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCustomer } from "@/lib/auth0";
import { db } from "@/lib/db";
import { TITLE_MAX, configSchema, defaultTitle, summarize } from "@/components/atelier/options";

const MAX_CREATIONS = 50;

const saveSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  title: z.string().trim().max(TITLE_MAX),
  config: configSchema,
  send: z.boolean(),
});

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Enregistre la création du client connecté. Avec `send`, la marque comme envoyée au tailleur
 * puis redirige vers le formulaire de rendez-vous de la page d'accueil.
 */
export async function saveCreation(input: unknown): Promise<SaveResult> {
  const customer = await requireCustomer("/atelier");

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Cette création contient une option inconnue. Rechargez la page." };
  const { config, send } = parsed.data;

  const fabric = await db.fabric.findFirst({ where: { id: config.fabricId, online: true } });
  if (!fabric) return { ok: false, error: "Ce tissu n'est plus disponible. Choisissez-en un autre." };

  // Le résumé lu par le tailleur est recalculé ici, jamais repris du navigateur.
  const data = {
    email: customer.email,
    name: customer.name,
    title: parsed.data.title || defaultTitle(config, fabric),
    summary: summarize(config, fabric),
    config: JSON.stringify(config),
    // Une création renvoyée après modification doit repasser devant le tailleur.
    ...(send ? { sentAt: new Date(), handledAt: null } : {}),
  };

  let id = parsed.data.id;
  const updated = id ? await db.creation.updateMany({ where: { id, userSub: customer.sub }, data }) : null;
  if (!updated?.count) {
    if ((await db.creation.count({ where: { userSub: customer.sub } })) >= MAX_CREATIONS) {
      return {
        ok: false,
        error: `Vous avez atteint ${MAX_CREATIONS} créations. Supprimez-en une dans « Mes créations » pour en enregistrer une nouvelle.`,
      };
    }
    id = (await db.creation.create({ data: { ...data, userSub: customer.sub } })).id;
  }

  revalidatePath("/mon-espace");
  if (send) redirect(`/?creation=${id}#rdv`);
  return { ok: true, id: id! };
}
