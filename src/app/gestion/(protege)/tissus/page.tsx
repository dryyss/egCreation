import type { Metadata } from "next";
import Link from "next/link";
import { setFabricOnline } from "@/app/gestion/_actions/tissus";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, PageHeader } from "@/components/gestion/ui";
import { labelOf } from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { FABRIC_FAMILIES, FABRIC_PATTERNS, fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Catalogue de tissus" };

export default async function FabricsPage() {
  await requireAdmin();
  const fabrics = await db.fabric.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const online = fabrics.filter((f) => f.online).length;

  return (
    <>
      <PageHeader
        title="Catalogue de tissus"
        subtitle={`${fabrics.length} tissu${fabrics.length > 1 ? "s" : ""}, dont ${online} en ligne`}
      >
        <Link href="/gestion/tissus/nouveau" className="btn btn-ink">
          Ajouter un tissu
        </Link>
      </PageHeader>

      <Card>
        <p className="text-[15px] text-slate">
          Chaque tissu ajouté ici apparaît dans l'atelier de création du site, avec sa gamme de prix.
        </p>
        {fabrics.length === 0 ? (
          <p className="border-t border-rule pt-4 text-slate">
            Le catalogue est vide : l'atelier de création du site n'a aucun tissu à proposer.
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {fabrics.map((f) => (
              <li key={f.id} className="flex flex-col border border-rule">
                <div aria-hidden="true" className="h-[72px]" style={fabricSwatchStyle(f.color, f.pattern)} />
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <div className="font-medium">{f.name}</div>
                  <div className="text-sm text-slate">
                    {f.gamme}, {labelOf(FABRIC_PATTERNS, f.pattern).toLowerCase()}
                  </div>
                  <div className="text-sm text-slate">{labelOf(FABRIC_FAMILIES, f.family)}</div>
                  <div className="text-sm text-navy">{f.online ? "En ligne" : "Masqué"}</div>
                  <div className="mt-auto flex flex-col items-start gap-1 pt-2">
                    <ActionButton action={setFabricOnline} fields={{ id: f.id, online: String(!f.online) }}>
                      {f.online ? "Masquer" : "Mettre en ligne"}
                    </ActionButton>
                    <Link
                      href={`/gestion/tissus/${f.id}`}
                      className="link inline-flex min-h-11 items-center text-[15px]"
                      aria-label={`Modifier ${f.name}`}
                    >
                      Modifier
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
