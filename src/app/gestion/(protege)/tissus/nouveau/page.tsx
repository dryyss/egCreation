import type { Metadata } from "next";
import { FabricForm } from "@/components/gestion/FabricForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";

export const metadata: Metadata = { title: "Ajouter un tissu" };

export default async function NewFabricPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Ajouter un tissu" subtitle="Il sera en ligne dès son enregistrement.">
        <CardLink href="/gestion/tissus">Retour au catalogue</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <FabricForm />
      </Card>
    </>
  );
}
