import type { Metadata } from "next";
import Link from "next/link";
import { advanceOrderStep } from "@/app/gestion/_actions/commandes";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, Chip, PageHeader, Pill, Tabs, TD, TH } from "@/components/gestion/ui";
import { capitalize, fittingLabel, labelOf, ORDER_TONE, remaining } from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { fabricSwatchStyle, ORDER_STEPS } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros } from "@/lib/format";

export const metadata: Metadata = { title: "Commandes" };

const TABS = [
  { key: "en-cours", label: "En cours", href: "/gestion/commandes" },
  { key: "livrees", label: "Livrées", href: "/gestion/commandes?vue=livrees" },
];
const STEPS = Object.keys(ORDER_STEPS);
const COLUMNS = ["Client", "Pièce", "Tissu", "Étape", "Essayage", "Prix", "Acompte", "Réglé", "Reste dû", "Action"];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await requireAdmin();
  const { vue } = await searchParams;
  const delivered = vue === "livrees";
  const now = new Date();

  const orders = await db.order.findMany({
    where: { step: delivered ? "livre" : { not: "livre" } },
    include: { client: true, fabric: true },
    orderBy: delivered ? { updatedAt: "desc" } : { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader title="Commandes" subtitle="Sur mesure, de la prise de mesures à la livraison">
        <Link href="/gestion/commandes/nouveau" className="btn btn-ink">
          Nouvelle commande
        </Link>
      </PageHeader>

      <Tabs tabs={TABS} current={delivered ? "livrees" : "en-cours"} />

      <Card>
        {orders.length === 0 ? (
          <p className="text-slate">{delivered ? "Aucune commande livrée pour le moment." : "Aucune commande en cours."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
              <thead>
                <tr>
                  {COLUMNS.map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const next = STEPS[STEPS.indexOf(o.step) + 1];
                  const rest = remaining(o);
                  return (
                    <tr key={o.id} className="border-t border-rule align-top">
                      <th scope="row" className={`${TD} text-left font-medium`}>
                        <Link href={`/gestion/commandes/${o.id}`} className="link">
                          {o.client.firstName} {o.client.lastName}
                        </Link>
                      </th>
                      <td className={TD}>{o.piece}</td>
                      <td className={TD}>
                        {o.fabric ? <Chip style={fabricSwatchStyle(o.fabric.color, o.fabric.pattern)} /> : null}
                        {o.fabricLabel}
                      </td>
                      <td className={TD}>
                        <Pill tone={ORDER_TONE[o.step]}>{labelOf(ORDER_STEPS, o.step)}</Pill>
                      </td>
                      <td className={TD}>{capitalize(fittingLabel(o, now))}</td>
                      <td className={`${TD} whitespace-nowrap`}>{euros(o.priceCents)}</td>
                      <td className={`${TD} whitespace-nowrap`}>{o.depositCents ? euros(o.depositCents) : "aucun"}</td>
                      <td className={`${TD} whitespace-nowrap`}>{euros(o.paidCents)}</td>
                      <td className={`${TD} whitespace-nowrap`}>
                        {rest == null ? "à définir" : rest === 0 ? "Soldé" : euros(rest)}
                      </td>
                      <td className={TD}>
                        <div className="flex flex-col items-start gap-2">
                          {next ? (
                            <ActionButton action={advanceOrderStep} fields={{ id: o.id, from: o.step }}>
                              Passer à : {labelOf(ORDER_STEPS, next)}
                            </ActionButton>
                          ) : null}
                          <Link href={`/gestion/commandes/${o.id}`} className="link inline-flex min-h-11 items-center text-[15px]">
                            Essayage, règlement, acompte
                          </Link>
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
