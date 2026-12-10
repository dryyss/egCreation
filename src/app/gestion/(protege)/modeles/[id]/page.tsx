import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteDesignForm, DesignForm } from "@/components/gestion/DesignForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { designImage } from "@/lib/vitrine";

export const metadata: Metadata = { title: "Modifier un modèle" };

export default async function EditDesignPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const design = await db.design.findUnique({ where: { id }, omit: { photo: true } });
  if (!design) notFound();

  return (
    <>
      <PageHeader title={design.name} subtitle={design.online ? "En ligne" : "Masqué"}>
        <CardLink href="/gestion/modeles">Retour aux modèles</CardLink>
      </PageHeader>
      <Card className="max-w-4xl">
        <DesignForm design={{ ...design, image: designImage(design) }} />
      </Card>
      <Card title="Supprimer ce modèle" className="max-w-4xl">
        <p className="text-[15px] text-body">
          Pour le retirer un temps du site, préférez « Masquer » dans la liste : vous le retrouverez tel quel.
        </p>
        <DeleteDesignForm designId={design.id} name={design.name} />
      </Card>
    </>
  );
}
