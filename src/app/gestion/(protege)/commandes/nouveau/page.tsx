import type { Metadata } from "next";
import Link from "next/link";
import { OrderForm } from "@/components/gestion/OrderForms";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { CUTS, configSchema } from "@/components/atelier/options";

export const metadata: Metadata = { title: "Nouvelle commande" };

type Search = { client?: string; creation?: string };

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const { client, creation: creationId } = await searchParams;
  const [clients, fabrics, styles, creation] = await Promise.all([
    db.client.findMany({
      select: { id: true, firstName: true, lastName: true, email: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    db.fabric.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.style.findMany({ where: { category: { in: ["revers", "gilet"] } }, orderBy: { sortOrder: "asc" } }),
    creationId ? db.creation.findUnique({ where: { id: creationId } }) : null,
  ]);
  const styleOptions = (category: string) =>
    styles.filter((s) => s.category === category).map((s) => ({ value: s.id, label: `${s.reference} · ${s.name}` }));

  // Commande ouverte depuis une création du site : tissu, revers, gilet et résumé sont repris,
  // et le client est retrouvé par son adresse e-mail s'il a déjà une fiche.
  let defaults: React.ComponentProps<typeof OrderForm>["defaults"] = {
    clientId: clients.some((c) => c.id === client) ? client : undefined,
  };
  if (creation) {
    let config: ReturnType<typeof configSchema.safeParse>["data"];
    try {
      config = configSchema.safeParse(JSON.parse(creation.config)).data;
    } catch {
      config = undefined;
    }
    const has = (id: string | null | undefined) => (id && styles.some((s) => s.id === id) ? id : undefined);
    defaults = {
      clientId: clients.find((c) => c.email && c.email.toLowerCase() === creation.email.toLowerCase())?.id,
      piece: config ? `Costume ${CUTS[config.cut].label.toLowerCase()}` : creation.title,
      fabricId: fabrics.some((f) => f.id === config?.fabricId) ? config?.fabricId : undefined,
      lapelStyleId: has(config?.lapelStyle),
      vestStyleId: has(config?.vest),
      details: creation.summary,
    };
  }

  return (
    <>
      <PageHeader title="Nouvelle commande">
        <CardLink href="/gestion/commandes">Retour aux commandes</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        {creation ? (
          <p className="border-l-2 border-gold bg-mist px-3 py-2 text-[15px]">
            Commande préparée à partir de la création « {creation.title} » de {creation.name}.
            {defaults.clientId ? "" : " Aucune fiche client ne porte son adresse e-mail : choisissez ou créez la fiche."}
          </p>
        ) : null}
        {clients.length === 0 || fabrics.length === 0 ? (
          <p className="text-body">
            Une commande se rattache à une fiche client et à un tissu du catalogue.{" "}
            {clients.length === 0 ? (
              <Link href="/gestion/clients/nouveau" className="link">
                Créez d'abord la fiche du client.
              </Link>
            ) : (
              <Link href="/gestion/tissus/nouveau" className="link">
                Ajoutez d'abord un tissu au catalogue.
              </Link>
            )}
          </p>
        ) : (
          <OrderForm
            clients={clients.map((c) => ({ value: c.id, label: `${c.lastName} ${c.firstName}` }))}
            fabrics={fabrics.map((f) => ({
              value: f.id,
              label: `${f.reference ? `${f.reference} · ` : ""}${f.name}, ${f.gamme}${f.online ? "" : " (masqué sur le site)"}`,
            }))}
            lapels={styleOptions("revers")}
            vests={styleOptions("gilet")}
            defaults={defaults}
          />
        )}
      </Card>
    </>
  );
}
