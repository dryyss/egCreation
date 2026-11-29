import type { Metadata } from "next";
import Link from "next/link";
import { markAlterationPaid, setAlterationStatus } from "@/app/gestion/_actions/retouches";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, PageHeader, Pill, Tabs, TD, TH } from "@/components/gestion/ui";
import { ALTERATION_TONE, labelOf } from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { ALTERATION_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros, isoDay, shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Retouches" };

const TABS = [
  { key: "en-cours", label: "À rendre", href: "/gestion/retouches" },
  { key: "rendues", label: "Rendues", href: "/gestion/retouches?vue=rendues" },
];
const STATUSES = Object.keys(ALTERATION_STATUS);
const NEXT_LABEL: Record<string, string> = { en_cours: "Commencer", pret: "Marquer prêt", rendu: "Marquer rendu" };

export default async function AlterationsPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await requireAdmin();
  const { vue } = await searchParams;
  const returned = vue === "rendues";
  const today = isoDay(new Date());

  const alterations = await db.alteration.findMany({
    where: { status: returned ? "rendu" : { not: "rendu" } },
    orderBy: returned ? { createdAt: "desc" } : [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    take: returned ? 100 : undefined,
  });

  return (
    <>
      <PageHeader title="Retouches" subtitle="Triées par date de remise">
        <Link href="/gestion/retouches/nouveau" className="btn btn-ink">
          Nouvelle retouche
        </Link>
      </PageHeader>

      <Tabs tabs={TABS} current={returned ? "rendues" : "en-cours"} />

      <Card>
        {alterations.length === 0 ? (
          <p className="text-slate">{returned ? "Aucune retouche rendue pour le moment." : "Aucune retouche à rendre."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
              <thead>
                <tr>
                  {["Client", "Vêtement et travail", "À rendre", "Statut", "Prix", "Règlement", "Action"].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {alterations.map((a) => {
                  const next = STATUSES[STATUSES.indexOf(a.status) + 1];
                  const dueDay = a.dueAt ? isoDay(a.dueAt) : null;
                  const late = !returned && dueDay != null && dueDay < today;
                  return (
                    <tr key={a.id} className="border-t border-rule align-top">
                      <th scope="row" className={`${TD} text-left font-medium`}>
                        {a.clientId ? (
                          <Link href={`/gestion/clients/${a.clientId}`} className="link">
                            {a.clientName}
                          </Link>
                        ) : (
                          a.clientName
                        )}
                        {a.phone ? (
                          <div className="font-normal">
                            <a href={`tel:${a.phone}`} className="text-[15px] whitespace-nowrap text-slate">
                              {a.phone}
                            </a>
                          </div>
                        ) : null}
                      </th>
                      <td className={TD}>
                        <div>{a.garment}</div>
                        <div className="text-[15px] text-slate">{a.work}</div>
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {a.dueAt ? (dueDay === today ? "Aujourd'hui" : shortDate(a.dueAt)) : "Sans date"}
                        {late ? <div className="text-sm font-medium">En retard</div> : null}
                      </td>
                      <td className={TD}>
                        <Pill tone={ALTERATION_TONE[a.status]}>{labelOf(ALTERATION_STATUS, a.status)}</Pill>
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>{euros(a.priceCents)}</td>
                      <td className={`${TD} whitespace-nowrap`}>{a.paid ? "Réglé" : "Non réglé"}</td>
                      <td className={TD}>
                        <div className="flex flex-wrap gap-2">
                          {next ? (
                            <ActionButton action={setAlterationStatus} fields={{ id: a.id, status: next }} variant="ink">
                              {NEXT_LABEL[next] ?? "Suivant"}
                            </ActionButton>
                          ) : null}
                          {!a.paid ? (
                            <ActionButton action={markAlterationPaid} fields={{ id: a.id }}>
                              Marquer réglé
                            </ActionButton>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
