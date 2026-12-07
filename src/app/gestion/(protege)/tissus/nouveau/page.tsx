import type { Metadata } from "next";
import { FabricForm } from "@/components/gestion/FabricForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Ajouter un tissu" };

export default async function NewFabricPage() {
  await requireAdmin();
  const books = await db.book.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title="Ajouter un tissu" subtitle="Il reste masqué jusqu'à sa mise en ligne depuis le catalogue.">
        <CardLink href="/gestion/tissus">Retour au catalogue</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <FabricForm books={books.map((b) => ({ value: b.id, label: `${b.name}, ${b.gamme}` }))} />
      </Card>
    </>
  );
}
