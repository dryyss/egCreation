import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { db } from "@/lib/db";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { Configurator } from "@/components/atelier/Configurator";
import {
  CUT_IDS,
  LAPELS,
  LAPEL_IDS,
  cleanInitials,
  configSchema,
  defaultTitle,
  type AtelierStyle,
  type Config,
} from "@/components/atelier/options";

export const metadata: Metadata = {
  title: "Atelier de création",
  description:
    "Composez votre costume sur mesure : coupe, tissu, revers, boutons et doublure. Enregistrez votre création puis réservez l'essayage avec le tailleur.",
};

// Paramètres d'URL acceptés : une création à rouvrir, ou une proposition du questionnaire conseil.
const PARAMS = ["creation", "sex", "cut", "lapel", "btn", "neck", "lining", "fabricId"] as const;
const CHOICES = ["sex", "cut", "lapel", "btn", "neck"] as const;

function parseConfig(json: string): Config | null {
  try {
    return configSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

export default async function AtelierPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params: Partial<Record<(typeof PARAMS)[number], string>> = {};
  for (const key of PARAMS) {
    const value = raw[key];
    if (typeof value === "string" && value) params[key] = value;
  }

  // Le chemin complet survit à l'inscription : la proposition du questionnaire n'est pas perdue.
  const query = new URLSearchParams(params).toString();
  const customer = await requireCustomer(query ? `/atelier?${query}` : "/atelier");

  // Seuls les champs publics partent vers le navigateur : jamais la référence fournisseur.
  const [rows, styles] = await Promise.all([
    db.fabric.findMany({
      where: { online: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        color: true,
        colorName: true,
        pattern: true,
        image: true,
        family: true,
        gamme: true,
        suitPriceCents: true,
        formal: true,
        light: true,
        bold: true,
        book: { select: { name: true } },
      },
    }),
    db.style.findMany({
      where: { online: true, category: { in: ["revers", "gilet"] } },
      orderBy: { sortOrder: "asc" },
      select: { id: true, category: true, name: true, description: true, widthCm: true, shape: true, compatible: true },
    }),
  ]);
  const fabrics = rows.map(({ book, suitPriceCents, ...f }) => ({ ...f, priceCents: suitPriceCents, book: book?.name ?? null }));
  const toStyle = ({ category: _category, compatible, ...s }: (typeof styles)[number]): AtelierStyle => ({
    ...s,
    compatible: compatible.split(",").filter(Boolean),
  });
  const vests = styles.filter((s) => s.category === "gilet").map(toStyle);
  let lapels = styles.filter((s) => s.category === "revers").map(toStyle);
  // Collection de revers pas encore en ligne : les trois formes de base restent proposées.
  if (lapels.length === 0) {
    lapels = LAPEL_IDS.map((id) => ({
      id,
      name: LAPELS[id].label,
      description: LAPELS[id].desc,
      widthCm: null,
      shape: id,
      compatible: [...CUT_IDS],
    }));
  }

  if (fabrics.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-night text-white">
        <AtelierHeader customer={customer} current="atelier" />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center gap-5 p-6">
          <h1 className="text-4xl">L&apos;atelier se prépare</h1>
          <p className="text-lg leading-relaxed text-silver">
            Les tissus ne sont pas encore en ligne. En attendant, le tailleur vous les présente à l&apos;atelier ou
            chez vous, sur rendez-vous.
          </p>
          <Link href="/#rdv" className="btn btn-gold">
            Prendre rendez-vous
          </Link>
        </main>
      </div>
    );
  }

  const isOnline = (id: string | undefined) => fabrics.some((f) => f.id === id);

  let initial: Config = {
    sex: "homme",
    build: 1,
    skin: 1,
    cut: "droit",
    fabricId: fabrics[0].id,
    lapel: "crante",
    satin: false,
    btn: "corne",
    lining: 0,
    neck: "cravate",
    trouser: "droit",
    pleats: false,
    cuffs: false,
    trouserFabricId: null,
    shirt: 0,
    collar: "classique",
    tie: 0,
    shoes: "noir",
    // Initiales du client, sauf si son nom est en réalité une adresse e-mail.
    initials: customer.name.includes("@")
      ? ""
      : cleanInitials(customer.name.split(/\s+/).map((word) => word.charAt(0)).join("")),
  };
  let creation: { id: string; title: string } | null = null;

  const saved = params.creation
    ? await db.creation.findFirst({ where: { id: params.creation, userSub: customer.sub } })
    : null;
  const savedConfig = saved && parseConfig(saved.config);

  if (saved && savedConfig) {
    // Tissu retiré de la vente depuis : on garde la création, avec le premier tissu en ligne.
    initial = isOnline(savedConfig.fabricId) ? savedConfig : { ...savedConfig, fabricId: fabrics[0].id };
    if (initial.trouserFabricId && !isOnline(initial.trouserFabricId)) initial = { ...initial, trouserFabricId: null };
    const fabric = fabrics.find((f) => f.id === initial.fabricId)!;
    // Titre vide = le client n'a pas nommé sa création, le titre suit la proposition par défaut.
    creation = { id: saved.id, title: saved.title === defaultTitle(initial, fabric) ? "" : saved.title };
  } else {
    // Proposition du questionnaire conseil : chaque valeur valide remplace le défaut, le reste est ignoré.
    const proposal: Record<string, unknown> = {};
    for (const key of CHOICES) {
      if (configSchema.shape[key].safeParse(params[key]).success) proposal[key] = params[key];
    }
    if (params.lining && /^\d$/.test(params.lining)) proposal.lining = Number(params.lining);
    if (isOnline(params.fabricId)) proposal.fabricId = params.fabricId;
    initial = configSchema.safeParse({ ...initial, ...proposal }).data ?? initial;
  }

  return (
    <div className="flex h-svh min-h-168 flex-col bg-night text-white lg:min-h-120">
      <AtelierHeader customer={customer} current="atelier" />
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">Atelier de création</h1>
        <Configurator fabrics={fabrics} lapels={lapels} vests={vests} initial={initial} creation={creation} />
      </main>
    </div>
  );
}
