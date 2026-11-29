import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { DeleteCreationButton } from "@/components/atelier/DeleteCreationButton";

// Page personnelle : jamais prérendue ni mise en cache.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes créations",
  description: "Retrouvez les costumes composés dans l'atelier de création, rouvrez-les ou réservez leur essayage.",
  robots: { index: false },
};

/** Lit l'identifiant du tissu dans le JSON enregistré, sans supposer qu'il est bien formé. */
function fabricIdOf(config: string): string | null {
  try {
    const id: unknown = JSON.parse(config)?.fabricId;
    return typeof id === "string" ? id : null;
  } catch {
    return null;
  }
}

const link = "inline-flex min-h-11 items-center py-2 text-gold underline underline-offset-4 hover:text-white";

export default async function MonEspacePage() {
  const customer = await requireCustomer("/mon-espace");

  const creations = await db.creation.findMany({
    where: { userSub: customer.sub },
    orderBy: { updatedAt: "desc" },
  });
  const fabricIds = creations.map((c) => fabricIdOf(c.config)).filter((id) => id !== null);
  const fabrics = fabricIds.length
    ? await db.fabric.findMany({ where: { id: { in: fabricIds } }, select: { id: true, name: true, color: true, pattern: true } })
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-night text-white">
      <AtelierHeader customer={customer} current="espace" />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-gold">Espace client</p>
            <h1 className="text-4xl lg:text-5xl">Mes créations</h1>
          </div>
          {creations.length > 0 && (
            <Link href="/atelier" className="btn btn-gold">
              Nouvelle création
            </Link>
          )}
        </div>

        {creations.length === 0 ? (
          <section className="flex flex-col items-start gap-5 border border-line bg-ink p-6 lg:p-10">
            <h2 className="text-3xl">Aucune création pour l&apos;instant</h2>
            <p className="max-w-xl text-lg leading-relaxed text-silver">
              Composez votre costume dans l&apos;atelier : coupe, tissu, revers, boutons et doublure. Vous le
              retrouverez ici, prêt à être envoyé au tailleur.
            </p>
            <Link href="/atelier" className="btn btn-gold">
              Ouvrir l&apos;atelier
            </Link>
          </section>
        ) : (
          <ul className="flex flex-col gap-4">
            {creations.map((creation) => {
              const fabric = fabrics.find((f) => f.id === fabricIdOf(creation.config));
              return (
                <li key={creation.id} className="flex gap-4 border border-line bg-ink p-4 lg:gap-6 lg:p-6">
                  <div
                    role="img"
                    aria-label={fabric ? `Tissu ${fabric.name}` : "Tissu retiré de la collection"}
                    className="size-14 shrink-0 border border-edge bg-panel lg:size-20"
                    style={fabric && fabricSwatchStyle(fabric.color, fabric.pattern)}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h2 className="break-words text-2xl lg:text-[28px]">{creation.title}</h2>
                      <p className={`text-[15px] ${creation.sentAt ? "text-gold" : "text-silver"}`}>
                        {creation.sentAt ? `Envoyée au tailleur le ${shortDate(creation.sentAt)}` : "Brouillon"}
                      </p>
                    </div>
                    <p className="break-words text-[17px] leading-normal">{creation.summary}</p>
                    <p className="text-[15px] text-silver">Modifiée le {shortDate(creation.updatedAt)}</p>
                    <div className="flex flex-wrap items-center gap-x-6 text-base">
                      <Link href={`/atelier?creation=${creation.id}`} className={link}>
                        Rouvrir dans l&apos;atelier
                      </Link>
                      <Link href={`/?creation=${creation.id}#rdv`} className={link}>
                        Prendre rendez-vous avec cette création
                      </Link>
                      <DeleteCreationButton id={creation.id} title={creation.title} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
