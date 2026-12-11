"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCustomer } from "@/lib/auth0";
import { db } from "@/lib/db";
import { TITLE_MAX, configSchema, defaultTitle, summarize, type AtelierStyle } from "@/components/atelier/options";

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
  const { send } = parsed.data;
  const config = { ...parsed.data.config };

  const fabric = await db.fabric.findFirst({ where: { id: config.fabricId, online: true } });
  if (!fabric) return { ok: false, error: "Ce tissu n'est plus disponible. Choisissez-en un autre." };

  // Styles de la collection : seuls ceux qui sont en ligne sont retenus, les autres sont oubliés.
  const ids = [config.lapelStyle, config.vest].filter((id): id is string => Boolean(id));
  const found = ids.length ? await db.style.findMany({ where: { id: { in: ids }, online: true } }) : [];
  const style = (id: string | null | undefined, category: string): AtelierStyle | null => {
    const s = found.find((x) => x.id === id && x.category === category);
    return s ? { ...s, compatible: s.compatible.split(",").filter(Boolean) } : null;
  };
  // Pantalon dépareillé : seulement dans un tissu en ligne, sinon il reprend celui de la veste.
  const trouserFabric =
    config.trouserFabricId && config.trouserFabricId !== fabric.id
      ? await db.fabric.findFirst({ where: { id: config.trouserFabricId, online: true }, select: { id: true, name: true } })
      : null;
  config.trouserFabricId = trouserFabric?.id ?? null;
  const lapel = style(config.lapelStyle, "revers");
  const vest = style(config.vest, "gilet");
  if (!lapel) delete config.lapelStyle;
  config.vest = vest?.id ?? null;

  // Le résumé lu par le tailleur est recalculé ici, jamais repris du navigateur.
  const data = {
    email: customer.email,
    name: customer.name,
    title: parsed.data.title || defaultTitle(config, fabric),
    summary: summarize(config, fabric, { lapel, vest, trouserFabric }),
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
