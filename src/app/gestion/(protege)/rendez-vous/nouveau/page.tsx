import type { Metadata } from "next";
import { AppointmentForm } from "@/components/gestion/AppointmentForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { isoDay } from "@/lib/format";

export const metadata: Metadata = { title: "Nouveau rendez-vous" };

export default async function NewAppointmentPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  await requireAdmin();
  const { client } = await searchParams;
  const clients = await db.client.findMany({
    select: { id: true, firstName: true, lastName: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <>
      <PageHeader title="Nouveau rendez-vous">
        <CardLink href="/gestion/rendez-vous">Retour aux rendez-vous</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <AppointmentForm
          clients={clients.map((c) => ({ value: c.id, label: `${c.lastName} ${c.firstName}` }))}
          defaultDay={isoDay(new Date())}
          defaultClientId={clients.some((c) => c.id === client) ? client : undefined}
        />
      </Card>
    </>
  );
}
