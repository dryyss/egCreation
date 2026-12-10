import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/gestion/ui";
import { NewPriceForm, PriceRow } from "@/components/gestion/PriceForms";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { seedVitrine } from "@/lib/vitrine";

function Columns() {
  return (
    <div aria-hidden="true" className="eyebrow flex gap-3 text-slate">
      <span className="flex-3">Prestation</span>
      <span className="flex-1">Prix</span>
      <span className="w-54" />
    </div>
  );
}

export const metadata: Metadata = { title: "Tarifs" };

export default async function PricesPage() {
  await requireAdmin();
  await seedVitrine();
  const rows = await db.priceItem.findMany({ orderBy: { sortOrder: "asc" } });
  const surMesure = rows.filter((r) => r.grid === "sur-mesure");
  const groups = [...new Set(rows.filter((r) => r.grid === "retouches").map((r) => r.group))];

  return (
    <>
      <PageHeader
        title="Tarifs"
        subtitle="Le sur-mesure s'affiche sur l'accueil, avec les six premières lignes de la première rubrique de retouches. La page Retouches montre toutes les rubriques."
      />
      <Card title="Sur-mesure" className="max-w-4xl">
        <Columns />
        <ul>
          {surMesure.map((r) => (
            <PriceRow key={r.id} row={r} />
          ))}
        </ul>
      </Card>
      {groups.map((group) => (
        <Card key={group} title={`Retouches · ${group}`} className="max-w-4xl">
          <Columns />
          <ul>
            {rows
              .filter((r) => r.grid === "retouches" && r.group === group)
              .map((r) => (
                <PriceRow key={r.id} row={r} />
              ))}
          </ul>
        </Card>
      ))}
      <Card title="Ajouter une prestation" className="max-w-4xl">
        <NewPriceForm groups={groups} />
      </Card>
    </>
  );
}
