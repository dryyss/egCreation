import type { Metadata } from "next";
import { AlterationForm } from "@/components/gestion/AlterationForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Nouvelle retouche" };

export default async function NewAlterationPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  await requireAdmin();
  const { client } = await searchParams;
  const clients = await db.client.findMany({
    select: { id: true, firstName: true, lastName: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <>
      <PageHeader title="Nouvelle retouche">
        <CardLink href="/gestion/retouches">Retour aux retouches</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <AlterationForm
          clients={clients.map((c) => ({ value: c.id, label: `${c.lastName} ${c.firstName}` }))}
          defaultClientId={clients.some((c) => c.id === client) ? client : undefined}
        />
      </Card>
    </>
  );
}
