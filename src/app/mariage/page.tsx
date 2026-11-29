import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { WeddingPlanner } from "@/components/site/WeddingPlanner";

export const metadata: Metadata = {
  title: "Costume de mariage sur mesure à Paris",
  description:
    "Costume, smoking et chemise de mariage sur mesure pour le marié, les témoins et les invités. Calculez le calendrier de votre tenue selon la date du mariage.",
};

const PHOTOS = [
  { src: "/images/univers/mariage-veste-blanche.jpg", alt: "Un marié en veste de cérémonie blanche, au bras de la mariée" },
  { src: "/images/univers/costume-bleu-jardin.jpg", alt: "Un homme en costume bleu trois pièces dans un jardin" },
  { src: "/images/univers/veste-brodee-or.webp", alt: "Détail d'une veste de smoking noire brodée de motifs dorés" },
];

export default function MariagePage() {
  return (
    <PageShell
      eyebrow="Mariage et cérémonie"
      title={<>Le costume de <em>votre mariage</em></>}
      intro="Un costume qu'on ne porte qu'une fois se prépare mieux que tous les autres. Costume trois pièces, smoking, veste brodée, chemise : tout se décide avec vous, dans le moindre détail."
    >
      <section className="mx-auto grid max-w-[1200px] grid-cols-1 gap-3 px-6 py-20 sm:grid-cols-3 lg:py-28">
        {PHOTOS.map((p) => (
          <div key={p.src} className="relative aspect-[3/4]">
            <Image src={p.src} alt={p.alt} fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover" />
          </div>
        ))}
      </section>

      <section className="bg-mist">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-6 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:py-28">
          <div className="flex flex-col gap-5">
            <p className="eyebrow text-slate">Votre calendrier</p>
            <h2 className="text-4xl leading-[1.1] sm:text-5xl">
              Quand faut-il <em>s'y prendre</em> ?
            </h2>
            <p className="text-[17px] leading-relaxed text-body">
              Donnez la date du mariage : voici les étapes à prévoir pour que le costume soit prêt sans stress, avec le
              temps de faire les ajustements.
            </p>
          </div>
          <WeddingPlanner />
        </div>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-20 lg:py-28">
        <h2 className="text-4xl leading-[1.1] sm:text-5xl">Pour le marié, et pour ceux qui l'entourent</h2>
        <ul className="grid gap-x-10 gap-y-10 md:grid-cols-3">
          {[
            ["Le marié", "Costume, smoking ou veste de cérémonie brodée. La chemise sur mesure peut être réalisée en même temps."],
            ["Témoins et cortège", "Des tenues accordées entre elles, chacune à la mesure de celui qui la porte."],
            ["Les invités", "Un costume pensé pour la cérémonie, que vous reporterez ensuite au quotidien."],
          ].map(([title, text]) => (
            <li key={title} className="flex flex-col gap-3 border-t border-ink pt-6">
              <h3 className="text-[26px]">{title}</h3>
              <p className="text-[17px] leading-relaxed text-body">{text}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-4">
          <Link href="/#rdv" className="btn btn-ink min-h-14">Prendre rendez-vous</Link>
          <Link href="/conseil" className="btn btn-outline min-h-14">Répondre au questionnaire conseil</Link>
        </div>
      </section>
    </PageShell>
  );
}
