import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader, TD, TH } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Clients et mesures" };

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; supprime?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);

  // Chaque mot doit se retrouver dans le prénom, le nom, le téléphone ou l'e-mail.
  const words = q.split(/\s+/).filter(Boolean);
  const clients = await db.client.findMany({
    where: {
      AND: words.map((w) => ({
        OR: [
          { firstName: { contains: w } },
          { lastName: { contains: w } },
          { phone: { contains: w } },
          { email: { contains: w } },
        ],
      })),
    },
    include: { _count: { select: { orders: true, alterations: true } } },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <>
      <PageHeader title="Clients et mesures" subtitle={`${clients.length} fiche${clients.length > 1 ? "s" : ""}`}>
        <Link href="/gestion/clients/nouveau" className="btn btn-ink">
          Nouveau client
        </Link>
      </PageHeader>

      {params.supprime ? (
        <p role="status" className="border-l-2 border-gold bg-mist px-3 py-2 text-[15px] text-body">
          La fiche a été supprimée, avec ses mesures, ses commandes et ses rendez-vous.
        </p>
      ) : null}

      <Card>
        <form action="/gestion/clients" role="search" className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
            <label htmlFor="q" className="text-[15px] font-medium">
              Rechercher par nom, téléphone ou e-mail
            </label>
            <input id="q" name="q" type="search" defaultValue={q} className="field" autoComplete="off" />
          </div>
          <button type="submit" className="btn btn-outline">
            Rechercher
          </button>
          {q ? (
            <Link href="/gestion/clients" className="link inline-flex min-h-12 items-center">
              Tout afficher
            </Link>
          ) : null}
        </form>

        {clients.length === 0 ? (
          <p className="border-t border-rule pt-4 text-slate">
            {q ? `Aucune fiche ne correspond à « ${q} ».` : "Aucun client pour le moment. Créez la première fiche."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
              <thead>
                <tr>
                  {["Client", "Téléphone", "E-mail", "Mesures", "Historique"].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-t border-rule">
                    <th scope="row" className={`${TD} text-left font-medium`}>
                      <Link href={`/gestion/clients/${c.id}`} className="link inline-flex min-h-11 items-center">
                        {c.lastName} {c.firstName}
                      </Link>
                    </th>
                    <td className={`${TD} whitespace-nowrap`}>{c.phone ?? "non renseigné"}</td>
                    <td className={TD}>{c.email ?? "non renseigné"}</td>
                    <td className={`${TD} whitespace-nowrap`}>
                      {c.measuredAt ? `Prises le ${shortDate(c.measuredAt)}` : "À prendre"}
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>
                      {c._count.orders} commande{c._count.orders > 1 ? "s" : ""}, {c._count.alterations} retouche
                      {c._count.alterations > 1 ? "s" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
