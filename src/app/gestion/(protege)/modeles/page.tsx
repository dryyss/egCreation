import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { moveDesign, setDesignOnline } from "@/app/gestion/_actions/vitrine";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, CardLink, PageHeader, TD, TH } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { MODEL_CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { designImage, seedVitrine } from "@/lib/vitrine";

export const metadata: Metadata = { title: "Modèles" };

export default async function DesignsPage() {
  await requireAdmin();
  await seedVitrine();
  const designs = await db.design.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, detail: true, categories: true, image: true, photoType: true, online: true, updatedAt: true },
  });

  return (
    <>
      <PageHeader
        title="Modèles"
        subtitle={`${designs.length} modèle${designs.length > 1 ? "s" : ""}, dont ${designs.filter((d) => d.online).length} en ligne, présentés dans les collections de l'accueil`}
      >
        <CardLink href="/gestion/modeles/nouveau">Ajouter un modèle</CardLink>
      </PageHeader>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-rule">
                <th className={TH}>Photo</th>
                <th className={TH}>Modèle</th>
                <th className={TH}>Collections</th>
                <th className={TH}>Site</th>
                <th className={TH}>Ordre</th>
                <th className={TH}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {designs.map((d, i) => (
                <tr key={d.id} className="border-b border-rule align-middle last:border-0">
                  <td className={TD}>
                    <div className="relative h-16 w-20 bg-mist">
                      <Image src={designImage(d)} alt="" fill sizes="80px" className="object-contain" />
                    </div>
                  </td>
                  <td className={TD}>
                    <div className="font-medium">{d.name}</div>
                    <div className="text-sm text-slate">{d.detail}</div>
                  </td>
                  <td className={TD}>
                    {d.categories
                      .split(",")
                      .map((c) => MODEL_CATEGORIES[c as keyof typeof MODEL_CATEGORIES] ?? c)
                      .join(", ")}
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>{d.online ? "En ligne" : "Masqué"}</td>
                  <td className={TD}>
                    <div className="flex gap-1">
                      {i > 0 ? (
                        <ActionButton action={moveDesign} fields={{ id: d.id, direction: "up" }}>
                          <span aria-hidden="true">↑</span>
                          <span className="sr-only">Monter {d.name}</span>
                        </ActionButton>
                      ) : null}
                      {i < designs.length - 1 ? (
                        <ActionButton action={moveDesign} fields={{ id: d.id, direction: "down" }}>
                          <span aria-hidden="true">↓</span>
                          <span className="sr-only">Descendre {d.name}</span>
                        </ActionButton>
                      ) : null}
                    </div>
                  </td>
                  <td className={TD}>
                    <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                      <Link href={`/gestion/modeles/${d.id}`} className="link inline-flex min-h-11 items-center" aria-label={`Modifier ${d.name}`}>
                        Modifier
                      </Link>
                      <ActionButton action={setDesignOnline} fields={{ id: d.id, online: String(!d.online) }}>
                        {d.online ? "Masquer" : "Mettre en ligne"}
                      </ActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
