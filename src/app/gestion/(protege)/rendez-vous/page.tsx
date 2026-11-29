import type { Metadata } from "next";
import Link from "next/link";
import { setAppointmentStatus } from "@/app/gestion/_actions/rendez-vous";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, Empty, PageHeader, Pill, Tabs } from "@/components/gestion/ui";
import { addDays, APPOINTMENT_TONE, capitalize, dayStart, labelOf, PLACE_SHORT } from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { APPOINTMENT_STATUS, NEEDS } from "@/lib/constants";
import { db } from "@/lib/db";
import { hour, isoDay, longDate } from "@/lib/format";

export const metadata: Metadata = { title: "Rendez-vous" };

const TABS = [
  { key: "prochains", label: "14 prochains jours", href: "/gestion/rendez-vous" },
  { key: "plus-tard", label: "Plus tard", href: "/gestion/rendez-vous?vue=plus-tard" },
  { key: "passes", label: "Passés", href: "/gestion/rendez-vous?vue=passes" },
];

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await requireAdmin();
  const { vue } = await searchParams;
  const view = vue === "passes" || vue === "plus-tard" ? vue : "prochains";

  const today = isoDay(new Date());
  const from = dayStart(today);
  const horizon = dayStart(addDays(today, 14));

  const appointments = await db.appointment.findMany({
    where: {
      startsAt: view === "passes" ? { lt: from } : view === "plus-tard" ? { gte: horizon } : { gte: from, lt: horizon },
    },
    include: { client: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { startsAt: view === "passes" ? "desc" : "asc" },
    take: view === "passes" ? 60 : undefined,
  });

  // Regroupement par jour (heure de Paris), dans l'ordre de la requête.
  const days = new Map<string, typeof appointments>();
  for (const a of appointments) {
    const key = isoDay(a.startsAt);
    days.set(key, [...(days.get(key) ?? []), a]);
  }

  return (
    <>
      <PageHeader title="Rendez-vous" subtitle="À l'atelier et à domicile, heure de Paris">
        <Link href="/gestion/rendez-vous/nouveau" className="btn btn-ink">
          Nouveau rendez-vous
        </Link>
      </PageHeader>

      <Tabs tabs={TABS} current={view} />

      {days.size === 0 ? (
        <Card>
          <p className="text-slate">
            {view === "passes"
              ? "Aucun rendez-vous passé."
              : view === "plus-tard"
                ? "Aucun rendez-vous au-delà des 14 prochains jours."
                : "Aucun rendez-vous dans les 14 prochains jours."}
          </p>
        </Card>
      ) : (
        [...days].map(([day, list]) => (
          <Card key={day} title={day === today ? "Aujourd'hui" : capitalize(longDate(list[0].startsAt))}>
            <ul>
              {list.map((a) => {
                const end = new Date(a.startsAt.getTime() + a.durationMin * 60_000);
                return (
                  <li key={a.id} className="flex flex-wrap gap-x-6 gap-y-3 border-t border-rule py-4">
                    <div className="w-28 shrink-0">
                      <div className="font-medium">{hour(a.startsAt)}</div>
                      <div className="text-sm text-slate">jusqu'à {hour(end)}</div>
                    </div>
                    <div className="min-w-0 flex-[1_1_280px]">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-medium">{a.name}</span>
                        <Pill tone={APPOINTMENT_TONE[a.status]}>{labelOf(APPOINTMENT_STATUS, a.status)}</Pill>
                      </div>
                      <div className="text-[15px] text-slate">
                        {labelOf(NEEDS, a.need)}, {labelOf(PLACE_SHORT, a.place).toLowerCase()}
                        {a.address ? ` : ${a.address}` : ""}
                      </div>
                      <div className="text-[15px]">
                        <a href={`tel:${a.phone}`} className="link">
                          {a.phone}
                        </a>
                        {a.email ? (
                          <>
                            {" "}
                            ·{" "}
                            <a href={`mailto:${a.email}`} className="link break-all">
                              {a.email}
                            </a>
                          </>
                        ) : null}
                        {a.client ? (
                          <>
                            {" "}
                            ·{" "}
                            <Link href={`/gestion/clients/${a.client.id}`} className="link">
                              Fiche client
                            </Link>
                          </>
                        ) : null}
                      </div>
                      {a.message ? <p className="mt-2 text-[15px] text-body">Note : {a.message}</p> : null}
                      {a.creation ? (
                        <p className="mt-2 border-l-2 border-gold pl-3 text-[15px]">
                          <span className="text-slate">Création envoyée depuis le site :</span> {a.creation}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      {a.status === "demande" ? (
                        <ActionButton action={setAppointmentStatus} fields={{ id: a.id, status: "confirme" }} variant="ink">
                          Confirmer
                        </ActionButton>
                      ) : null}
                      {a.status === "confirme" ? (
                        <ActionButton action={setAppointmentStatus} fields={{ id: a.id, status: "termine" }}>
                          Terminer
                        </ActionButton>
                      ) : null}
                      {a.status === "demande" || a.status === "confirme" ? (
                        <ActionButton action={setAppointmentStatus} fields={{ id: a.id, status: "annule" }}>
                          {a.status === "demande" ? "Refuser" : "Annuler"}
                        </ActionButton>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))
      )}
    </>
  );
}
