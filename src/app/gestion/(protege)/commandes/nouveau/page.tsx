import type { Metadata } from "next";
import Link from "next/link";
import { OrderForm } from "@/components/gestion/OrderForms";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Nouvelle commande" };

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  await requireAdmin();
  const { client } = await searchParams;
  const [clients, fabrics] = await Promise.all([
    db.client.findMany({
      select: { id: true, firstName: true, lastName: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    db.fabric.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);

  return (
    <>
      <PageHeader title="Nouvelle commande">
        <CardLink href="/gestion/commandes">Retour aux commandes</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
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
              label: `${f.name}, ${f.gamme}${f.online ? "" : " (masqué sur le site)"}`,
            }))}
            defaultClientId={clients.some((c) => c.id === client) ? client : undefined}
          />
        )}
      </Card>
    </>
  );
}
