import type { Metadata } from "next";
import { DesignForm } from "@/components/gestion/DesignForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";

export const metadata: Metadata = { title: "Ajouter un modèle" };

export default async function NewDesignPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Ajouter un modèle" subtitle="Il apparaît aussitôt dans les collections cochées">
        <CardLink href="/gestion/modeles">Retour aux modèles</CardLink>
      </PageHeader>
      <Card className="max-w-4xl">
        <DesignForm />
      </Card>
    </>
  );
}
