import type { Metadata } from "next";
import { ClientForm } from "@/components/gestion/ClientForms";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";

export const metadata: Metadata = { title: "Nouveau client" };

export default async function NewClientPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Nouveau client" subtitle="Les mesures se saisissent ensuite, sur la fiche.">
        <CardLink href="/gestion/clients">Retour aux clients</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <ClientForm />
      </Card>
    </>
  );
}
