import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientForm, DeleteClientForm, MeasurementsForm } from "@/components/gestion/ClientForms";
import { Card, CardLink, Empty, PageHeader, Pill } from "@/components/gestion/ui";
import {
  ALTERATION_TONE,
  APPOINTMENT_TONE,
  labelOf,
  ORDER_TONE,
  paymentLabel,
  PLACE_SHORT,
} from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { ALTERATION_STATUS, APPOINTMENT_STATUS, MEASUREMENTS, NEEDS, ORDER_STEPS } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros, hour, isoDay, shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Fiche client" };

/** Mesures enregistrées (JSON), limitées aux clés connues et aux nombres. */
function parseMeasurements(json: string | null): Record<string, number> {
  if (!json) return {};
  try {
    const raw: unknown = JSON.parse(json);
    if (!raw || typeof raw !== "object") return {};
    return Object.fromEntries(
      Object.entries(raw).filter((entry): entry is [string, number] => entry[0] in MEASUREMENTS && typeof entry[1] === "number"),
    );
  } catch {
    return {};
  }
}

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const client = await db.client.findUnique({
    where: { id },
    include: {
      orders: { orderBy: { createdAt: "desc" } },
      alterations: { orderBy: { createdAt: "desc" } },
      appointments: { orderBy: { startsAt: "desc" } },
    },
  });
  if (!client) notFound();

  const name = `${client.firstName} ${client.lastName}`;
  const measurements = parseMeasurements(client.measurements);
  const count = Object.keys(measurements).length;
  const total = Object.keys(MEASUREMENTS).length;

  return (
    <>
      <PageHeader
        title={name}
        subtitle={
          count === 0
            ? "Mesures à prendre"
            : `${count} mesure${count > 1 ? "s" : ""} sur ${total}${client.measuredAt ? `, prises le ${shortDate(client.measuredAt)}` : ""}`
        }
      >
        <Link href={`/gestion/rendez-vous/nouveau?client=${client.id}`} className="btn btn-outline">
          Rendez-vous
        </Link>
        <Link href={`/gestion/retouches/nouveau?client=${client.id}`} className="btn btn-outline">
          Retouche
        </Link>
        <Link href={`/gestion/commandes/nouveau?client=${client.id}`} className="btn btn-ink">
          Commande
        </Link>
      </PageHeader>
      <div>
        <CardLink href="/gestion/clients">Retour aux clients</CardLink>
      </div>

      <Card title="Coordonnées et notes">
        <ClientForm client={client} />
      </Card>

      <Card title="Mesures">
        <p className="text-[15px] text-slate">
          En centimètres. Laissez vide ce qui n'a pas été pris ; un demi-centimètre s'écrit 40,5.
        </p>
        <MeasurementsForm
          clientId={client.id}
          measurements={measurements}
          measuredDay={isoDay(client.measuredAt ?? new Date())}
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Commandes">
          {client.orders.length === 0 ? (
            <Empty>Aucune commande.</Empty>
          ) : (
            <ul>
              {client.orders.map((o) => (
                <li key={o.id} className="flex flex-col items-start gap-1 border-t border-rule py-3">
                  <Link href={`/gestion/commandes/${o.id}`} className="link font-medium">
                    {o.piece}
                  </Link>
                  <span className="text-[15px] text-slate">
                    {o.fabricLabel}, {euros(o.priceCents)}, {paymentLabel(o).toLowerCase()}
                  </span>
                  <Pill tone={ORDER_TONE[o.step]}>{labelOf(ORDER_STEPS, o.step)}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Retouches">
          {client.alterations.length === 0 ? (
            <Empty>Aucune retouche.</Empty>
          ) : (
            <ul>
              {client.alterations.map((a) => (
                <li key={a.id} className="flex flex-col items-start gap-1 border-t border-rule py-3">
                  <span className="font-medium">{a.garment}</span>
                  <span className="text-[15px] text-slate">
                    {a.work}, {euros(a.priceCents)}, {a.paid ? "réglé" : "non réglé"}
                    {a.dueAt ? `, à rendre le ${shortDate(a.dueAt)}` : ""}
                  </span>
                  <Pill tone={ALTERATION_TONE[a.status]}>{labelOf(ALTERATION_STATUS, a.status)}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Rendez-vous">
          {client.appointments.length === 0 ? (
            <Empty>Aucun rendez-vous.</Empty>
          ) : (
            <ul>
              {client.appointments.map((a) => (
                <li key={a.id} className="flex flex-col items-start gap-1 border-t border-rule py-3">
                  <span className="font-medium">
                    {shortDate(a.startsAt)} à {hour(a.startsAt)}
                  </span>
                  <span className="text-[15px] text-slate">
                    {labelOf(NEEDS, a.need)}, {labelOf(PLACE_SHORT, a.place).toLowerCase()}
                  </span>
                  <Pill tone={APPOINTMENT_TONE[a.status]}>{labelOf(APPOINTMENT_STATUS, a.status)}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Supprimer la fiche">
        <p className="max-w-3xl text-[15px] text-body">
          À faire quand le client demande l'effacement de ses données. La suppression est définitive : la fiche, les
          mesures, les commandes et les rendez-vous disparaissent. Les retouches restent dans l'historique de
          l'atelier, sans nom ni téléphone.
        </p>
        <DeleteClientForm clientId={client.id} name={name} />
      </Card>
    </>
  );
}
