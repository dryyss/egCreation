import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { getPrices } from "@/lib/vitrine";

export const metadata: Metadata = {
  title: "Retouches à Paris 8e : tarifs de l'atelier",
  description:
    "Ourlets, reprises de ceinture, doublures, fermetures, robes de soirée. Un atelier de retouches complet rue de Ponthieu, avec la grille des tarifs.",
};

export default async function RetouchesPage() {
  const { retouches: tarifsRetouches } = await getPrices();
  return (
    <PageShell
      eyebrow="Atelier de retouches"
      title={<>Vos vêtements, <em>remis à votre mesure</em></>}
      intro="Quarante ans de métier et un atelier complet sur place : ourlets, reprises, doublures, costumes, robes de soirée. Pour vos vêtements comme pour ceux de la maison."
    >
      <section className="mx-auto grid max-w-[1200px] gap-16 px-6 py-20 lg:grid-cols-2 lg:py-28">
        {tarifsRetouches.map((group) => (
          <div key={group.title} className="flex flex-col gap-6">
            <h2 className="text-4xl">{group.title}</h2>
            <dl className="text-[17px]">
              {group.rows.map((t) => (
                <div key={t.label} className="flex justify-between gap-4 border-b border-rule py-4">
                  <dt>{t.label}</dt>
                  <dd className="font-medium whitespace-nowrap">{t.price}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      <section className="bg-mist">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
          <div className="relative aspect-[4/3]">
            <Image
              src="/images/univers/detail-rayure-manche.jpg"
              alt="Détail d'une manche de veste à rayures, quatre boutons"
              fill
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-4xl leading-[1.1]">
              Vestes, robes, pièces délicates : <em>sur devis</em>
            </h2>
            <p className="text-[17px] leading-relaxed text-body">
              Cintrer une veste, reprendre des manches, ajuster une robe de soirée ou une tenue de cérémonie : chaque
              pièce est différente. Passez à l'atelier avec le vêtement, Eric vous donne le prix et la date de remise
              sur place.
            </p>
            <p className="text-[17px] leading-relaxed text-body">
              Vous ne pouvez pas vous déplacer ? L'atelier vient à vous, à domicile ou au bureau, sur rendez-vous.
            </p>
            <Link href="/#rdv" className="btn btn-ink mt-2 self-start">Déposer une retouche</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
