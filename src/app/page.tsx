import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ModelsGrid } from "@/components/site/ModelsGrid";
import { BookingForm } from "@/components/site/BookingForm";
import { FabricVideo } from "@/components/site/FabricVideo";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth0";
import { fabricSwatchStyle } from "@/lib/constants";
import { isoDay } from "@/lib/format";
import { appBaseUrl } from "@/lib/stripe";
import { getReviews } from "@/lib/reviews";
import { models, site, tarifsRetouches, tarifsSurMesure } from "@/lib/site";

const STEPS = [
  {
    when: "Premier rendez-vous, 30 minutes",
    title: "On dessine votre costume",
    text: "Tissu, forme du col, nombre de boutons, poches, doublure, initiales brodées à l'intérieur. La personnalisation est comprise, sans limite.",
  },
  {
    when: "Pendant le même rendez-vous",
    title: "La prise de mesures",
    text: "17 points de mesure, à l'atelier ou à votre domicile. Tout est conservé dans votre fiche pour vos prochaines commandes.",
  },
  {
    when: "Second rendez-vous, 15 minutes",
    title: "L'essayage",
    text: "Vous passez le costume, on décide ensemble des derniers ajustements. Ils sont faits à l'atelier, sans frais de retouche.",
  },
];

const FIGURES = [
  ["40 ans", "de métier, tailleur et retoucheur"],
  ["17 mesures", "prises une fois, gardées dans votre fiche"],
  ["2 rendez-vous", "30 minutes, puis 15 minutes d'essayage"],
  ["0 €", "de frais pour les ajustements d'essayage"],
];

const ALSO = [
  {
    title: "Chemises",
    text: "Sur mesure, dès 140 €. Col, poignets et tissu choisis avec vous, confectionnées par un chemisier français.",
    href: "/#rdv",
    cta: "Prendre rendez-vous",
  },
  {
    title: "Chaussures",
    text: "La maison chausse aussi ses clients, pour accorder les souliers au costume. Parlez-en à Eric lors de votre rendez-vous.",
    href: "/#rdv",
    cta: "En parler à l'atelier",
  },
  {
    title: "Retouches",
    text: "Ourlets, reprises, doublures, robes de soirée. Un atelier complet sur place, pour vos vêtements comme pour les nôtres.",
    href: "/retouches",
    cta: "Voir les tarifs",
  },
  {
    title: "À domicile",
    text: "Eric se déplace chez vous ou à votre bureau, avec ses tissus, pour la prise de mesures comme pour l'essayage.",
    href: "/#rdv",
    cta: "Demander un déplacement",
  },
];

const GALLERY = [
  { src: "/images/univers/femme-vert-escalier.jpg", alt: "Femme en tailleur vert sombre dans un escalier en colimaçon" },
  { src: "/images/univers/smoking-assis.jpg", alt: "Homme en smoking bleu nuit, nœud papillon rouge" },
  { src: "/images/univers/tailleur-rouge-piano.jpg", alt: "Femme en tailleur rouge appuyée sur un piano" },
  { src: "/images/univers/femme-bordeaux-bar.jpg", alt: "Femme en costume bordeaux accoudée à un bar" },
];

type Search = { creation?: string; modele?: string };

// Images d'ambiance des trois étapes : le tracé, la prise de mesures, l'essayage.
const STEP_IMAGES = [
  "/ambiance/06-trace-a-la-craie.webp",
  "/ambiance/02-mesure-laine-rayee.webp",
  "/ambiance/13-cabine-essayage.webp",
];

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  // Mur de tissus : 16 échantillons pris à intervalles réguliers dans tout le catalogue en ligne,
  // pour montrer sa variété plutôt que les seize premiers d'un même livre.
  const allFabrics = await db.fabric.findMany({
    where: { online: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, color: true, pattern: true, image: true },
  });
  // Chaque couleur est propre à son tissu : on choisit donc de proche en proche le tissu le plus
  // éloigné, en teinte et en motif, de ceux déjà retenus. Le mur mêle ainsi bleus, gris, bruns,
  // teintes vives, unis, rayures et carreaux. Les tissus photographiés passent d'abord.
  const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) || 0);
  const gap = (a: (typeof allFabrics)[number], b: (typeof allFabrics)[number]) => {
    const [x, y] = [rgb(a.color), rgb(b.color)];
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) + (a.pattern === b.pattern ? 0 : 60);
  };
  const pool = allFabrics.some((f) => f.image) ? allFabrics.filter((f) => f.image) : allFabrics;
  const fabrics = pool.slice(0, 1);
  while (fabrics.length < Math.min(16, pool.length)) {
    let best = pool[0];
    let bestGap = -1;
    for (const f of pool) {
      const g = Math.min(...fabrics.map((chosen) => gap(f, chosen)));
      if (g > bestGap) [best, bestGap] = [f, g];
    }
    fabrics.push(best);
  }
  const reviews = await getReviews();
  const fabricCount = allFabrics.length;

  let creation: { id: string; summary: string } | undefined;
  if (params.creation) {
    const customer = await getCustomer();
    const found = customer && (await db.creation.findFirst({ where: { id: params.creation, userSub: customer.sub } }));
    if (found) creation = { id: found.id, summary: found.summary };
  }
  const model = models.find((m) => m.slug === params.modele)?.name;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: site.name,
    description: "Tailleur et retoucheur : costumes, smokings et chemises sur mesure pour hommes et femmes.",
    url: appBaseUrl(),
    telephone: "+33698291858",
    email: site.email,
    image: `${appBaseUrl()}/images/univers/marie-costume-rouille.jpg`,
    address: { "@type": "PostalAddress", streetAddress: site.street, postalCode: site.postalCode, addressLocality: site.city, addressCountry: "FR" },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "08:00",
      closes: "19:00",
    },
    sameAs: [site.instagram, site.facebook],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header />
      <main>
        {/* Ouverture */}
        <section className="relative isolate overflow-hidden bg-night text-white">
          <Image
            src="/ambiance/01-banniere-atelier-bordeaux.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover object-[80%_50%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-night/75 lg:bg-transparent lg:bg-linear-to-r lg:from-night lg:via-night/80 lg:to-transparent"
          />
          <div className="mx-auto flex max-w-[1200px] flex-col justify-center px-6 pt-12 pb-16 lg:min-h-[min(80vh,760px)] lg:py-24">
            <div className="flex max-w-[640px] flex-col gap-7">
              <p className="eyebrow text-gold">Tailleur et retoucheur depuis 40 ans</p>
              <h1 className="text-[40px] leading-[1.08] sm:text-6xl lg:text-[56px] xl:text-[72px]">
                Votre costume sur mesure, <em>à l'atelier</em> ou chez vous.
              </h1>
              <p className="max-w-[520px] text-lg leading-relaxed text-silver">
                Costumes, smokings et chemises pour hommes et femmes. Deux rendez-vous suffisent : la prise de mesures,
                puis l'essayage.
              </p>
              <div className="flex flex-wrap gap-3 pt-2 max-sm:flex-col">
                <Link href="#rdv" className="btn btn-gold min-h-14 px-6">Réserver ma prise de mesures</Link>
                <Link href="#modeles" className="btn btn-ghost min-h-14 px-6">Voir les modèles</Link>
              </div>
              <Link
                href="/conseil"
                className="group mt-4 flex max-w-[560px] items-center gap-5 border border-gold bg-night/60 p-5 backdrop-blur-sm transition-colors hover:bg-night/80 sm:p-6"
              >
                <span className="flex flex-col gap-2">
                  <span className="eyebrow text-gold">Nouveau : le conseiller en ligne</span>
                  <span className="font-serif text-2xl leading-tight sm:text-[28px]">Quel costume est fait pour vous ?</span>
                  <span className="text-[15px] leading-relaxed text-silver">
                    20 questions sur l'occasion, votre activité et vos goûts. Vous repartez avec une coupe, trois
                    tissus et des finitions.
                  </span>
                  <span className="mt-1 text-[13px] font-medium tracking-[0.16em] text-gold uppercase">Trouver mon costume</span>
                </span>
                <span aria-hidden="true" className="font-serif text-4xl text-gold transition-transform group-hover:translate-x-1 motion-reduce:transition-none">
                  →
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* La maison en chiffres */}
        <section aria-label="L'atelier en quelques chiffres" className="grid border-b border-rule lg:grid-cols-2">
          <div className="relative min-h-[280px] lg:min-h-[460px]">
            <Image src="/ambiance/07-boutonniere-main.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center gap-10 px-6 py-14 lg:px-16">
            <div className="flex flex-col gap-4">
              <p className="eyebrow text-slate">La maison</p>
              <h2 className="text-4xl leading-[1.1] sm:text-5xl">
                Quarante ans <em>de métier</em>
              </h2>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-8">
              {FIGURES.map(([n, label]) => (
                <div key={n} className="flex flex-col-reverse justify-end gap-1 border-l border-gold pl-4 sm:pl-5">
                  <dt className="text-[15px] text-slate">{label}</dt>
                  <dd className="font-serif text-[26px] leading-tight sm:text-4xl">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Les tissus en vidéo */}
        <section id="tissus" className="relative overflow-hidden bg-night text-white">
          {/* Halo : la même image, très floue, donne sa couleur à toute la section. */}
          <Image
            src="/videos/tissus-deperlants.jpg"
            alt=""
            fill
            sizes="100vw"
            aria-hidden="true"
            className="scale-125 object-cover opacity-35 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-20 sm:py-28 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-32">
            <FabricVideo />
            <div className="flex flex-col gap-7">
              <p className="eyebrow text-gold">Les tissus de la maison</p>
              <h2 className="text-[44px] leading-[1.05] sm:text-6xl xl:text-[68px]">
                Une laine qui ne craint pas <em>l'averse</em>
              </h2>
              <p className="max-w-[540px] text-lg leading-relaxed text-silver">
                Parmi les tissus de la maison, des laines déperlantes : l'eau perle et glisse au lieu de pénétrer la
                fibre. Une averse en sortant du bureau, un verre renversé au vin d'honneur, et le costume reste net.
              </p>
              <dl className="grid max-w-[540px] grid-cols-3 gap-4 border-y border-line py-6">
                {[
                  [fabricCount > 1 ? String(fabricCount) : "2", fabricCount > 1 ? "tissus à découvrir en ligne" : "livres de tissus à l'atelier"],
                  ["150 et 180", "laines Super, fines et souples"],
                  ["Déperlant", "l'eau perle et glisse sur la laine"],
                ].map(([n, label]) => (
                  <div key={label} className="flex flex-col-reverse justify-end gap-1.5">
                    <dt className="text-[14px] leading-snug text-silver">{label}</dt>
                    <dd className="font-serif text-[28px] leading-none text-gold sm:text-4xl">{n}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-3">
                <Link href="/atelier" className="btn btn-gold min-h-14 px-6">Choisir mon tissu</Link>
                <Link href="#rdv" className="btn btn-ghost min-h-14 px-6">Les voir à l'atelier</Link>
              </div>
            </div>
          </div>
        </section>

        {/* Le sur-mesure */}
        <section id="sur-mesure" className="mx-auto flex max-w-[1200px] flex-col gap-14 px-6 py-16 sm:py-24 lg:py-32">
          <div className="flex max-w-[680px] flex-col gap-4">
            <p className="eyebrow text-slate">Le sur-mesure</p>
            <h2 className="text-4xl leading-[1.1] sm:text-5xl">
              Comment se passe la création de <em>votre</em> costume
            </h2>
          </div>
          <ol className="grid gap-x-10 gap-y-12 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3">
                <div className="relative mb-3 aspect-[4/3]">
                  <Image src={STEP_IMAGES[i]} alt="" fill sizes="(min-width: 768px) 380px, 100vw" className="object-cover" />
                </div>
                <span aria-hidden="true" className="font-serif text-5xl text-gold italic">{i + 1}</span>
                <p className="eyebrow text-slate">{s.when}</p>
                <h3 className="text-[28px] leading-tight">{s.title}</h3>
                <p className="text-[17px] leading-relaxed text-body">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="max-w-[680px] text-[17px] leading-relaxed text-body">
            Le prix dépend uniquement du tissu choisi : laine Super 120, 150 ou 180, lin, tissus de grandes maisons.
            Toutes les étapes de fabrication sont suivies par l'atelier, de la prise de mesures à la livraison.
          </p>
        </section>

        {/* Conseil et atelier de création */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:gap-20 lg:py-32">
            <div className="flex flex-col gap-10">
              <div className="flex flex-col gap-4">
                <p className="eyebrow text-gold">Avant le rendez-vous</p>
                <h2 className="text-4xl leading-[1.1] sm:text-5xl">
                  Tout un mur de tissus. <em>À vous de composer.</em>
                </h2>
              </div>
              <div className="flex flex-col gap-3 border-t border-line pt-6">
                <h3 className="text-2xl">Le questionnaire conseil</h3>
                <p className="text-[17px] leading-relaxed text-silver">
                  Vingt questions sur l'occasion, votre activité et vos goûts. Vous repartez avec une proposition de
                  coupe, de tissus et de finitions, qu'Eric affine avec vous.
                </p>
                <Link href="/conseil" className="btn btn-gold mt-2 self-start">Répondre au questionnaire</Link>
              </div>
              <div className="flex flex-col gap-3 border-t border-line pt-6">
                <h3 className="text-2xl">L'atelier de création</h3>
                <p className="text-[17px] leading-relaxed text-silver">
                  Choisissez la coupe, le tissu, le revers, les boutons et la doublure, pièce par pièce, et voyez votre
                  costume prendre forme. Vos créations sont gardées dans votre espace.
                </p>
                <Link href="/atelier" className="btn btn-ghost mt-2 self-start">Ouvrir l'atelier</Link>
              </div>
            </div>
            <div aria-hidden="true" className="grid grid-cols-4 gap-2.5">
              {fabrics.map((f) => (
                <div key={f.id} className="aspect-square" style={fabricSwatchStyle(f.color, f.pattern, f.image)} />
              ))}
            </div>
          </div>
        </section>

        {/* Modèles */}
        <section id="modeles" className="bg-mist">
          <div className="mx-auto max-w-[1200px] px-6 py-16 sm:py-24 lg:py-32">
            <ModelsGrid />
          </div>
        </section>

        {/* Univers */}
        <section className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 py-16 sm:py-24 lg:py-32">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex max-w-[620px] flex-col gap-4">
              <p className="eyebrow text-slate">Pour elle, pour lui, pour le grand jour</p>
              <h2 className="text-4xl leading-[1.1] sm:text-5xl">
                Des pièces faites pour <em>être portées</em>
              </h2>
            </div>
            <Link href="/mariage" className="link py-2 text-[17px]">Préparer une tenue de mariage</Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {GALLERY.map((g, i) => (
              <li key={g.src} className={`relative aspect-[3/4] ${i % 2 ? "lg:mt-10" : ""}`}>
                <Image src={g.src} alt={g.alt} fill sizes="(min-width: 1024px) 290px, 50vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </section>

        {/* La maison fait aussi */}
        <section className="border-y border-rule bg-white">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 py-24">
            <h2 className="text-4xl leading-[1.1] sm:text-5xl">
              La maison fait <em>aussi</em>
            </h2>
            <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {ALSO.map((a) => (
                <li key={a.title} className="flex flex-col gap-3 border-t border-ink pt-6">
                  <h3 className="text-[26px]">{a.title}</h3>
                  <p className="text-[16px] leading-relaxed text-body">{a.text}</p>
                  <Link href={a.href} className="link mt-auto self-start py-2">{a.cta}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Tarifs */}
        <section id="tarifs" className="mx-auto grid max-w-[1200px] gap-16 px-6 py-24 lg:grid-cols-2 lg:py-32">
          <div className="flex flex-col gap-6">
            <h2 className="text-4xl leading-[1.1]">Tarifs sur-mesure</h2>
            <dl className="text-[17px]">
              {tarifsSurMesure.map((t) => (
                <div key={t.label} className="flex justify-between gap-4 border-b border-rule py-4">
                  <dt>{t.label}</dt>
                  <dd className="font-medium whitespace-nowrap">{t.price}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[15px] text-slate">Le prix varie selon le tissu. Personnalisation et ajustements d'essayage compris.</p>
          </div>
          <div className="flex flex-col gap-6">
            <h2 className="text-4xl leading-[1.1]">Atelier de retouches</h2>
            <dl className="text-[17px]">
              {tarifsRetouches[0].rows.slice(0, 6).map((t) => (
                <div key={t.label} className="flex justify-between gap-4 border-b border-rule py-4">
                  <dt>{t.label}</dt>
                  <dd className="font-medium whitespace-nowrap">{t.price}</dd>
                </div>
              ))}
            </dl>
            <Link href="/retouches" className="link self-start py-2">Voir toute la grille des retouches</Link>
          </div>
        </section>

        {/* Avis */}
        <section id="avis" className="bg-ink text-white">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 py-16 sm:py-24 lg:py-32">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-4xl leading-[1.1] sm:text-5xl">
                Ce que disent <em>les clients</em>
              </h2>
              {reviews.live && reviews.rating ? (
                <a href={reviews.url} className="eyebrow py-3 text-gold underline underline-offset-4 hover:text-white">
                  {reviews.rating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} sur 5
                  {reviews.count ? `, ${reviews.count} avis sur Google` : " sur Google"}
                </a>
              ) : (
                <p className="eyebrow text-gold">Avis publiés sur Google</p>
              )}
            </div>
            <ul className="grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {reviews.items.map((r) => (
                <li key={r.author}>
                  <figure className="flex h-full flex-col gap-4 border-t border-line pt-6">
                    <p className="eyebrow text-gold">{r.tag ?? r.when ?? "Avis Google"}</p>
                    <blockquote className="font-serif text-[21px] leading-snug italic">« {r.text} »</blockquote>
                    <figcaption className="mt-auto text-[15px] text-silver">{r.author}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Rendez-vous */}
        <section id="rdv" className="relative isolate overflow-hidden bg-night text-white">
          <Image src="/ambiance/08-paris-au-crepuscule.webp" alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-night/70 lg:bg-transparent lg:bg-linear-to-r lg:from-night lg:via-night/70 lg:to-transparent" />
          <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-6 py-20 lg:py-28">
            <p className="eyebrow text-gold">À l'atelier ou chez vous</p>
            <h2 className="text-4xl leading-[1.1] sm:text-6xl">
              Prendre <em>rendez-vous</em>
            </h2>
            <p className="max-w-[520px] text-lg leading-relaxed text-silver">
              Choisissez un créneau, à l'atelier ou chez vous. Eric vous rappelle pour confirmer le rendez-vous.
            </p>
          </div>
        </section>
        <section className="mx-auto grid max-w-[1200px] gap-14 px-6 py-16 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
          <address className="self-start border-t border-rule pt-6 text-[17px] leading-loose text-body not-italic">
            {site.street}, {site.postalCode} {site.city}
            <br />
            {site.hours}
            <br />
            <a href={site.phoneHref} className="link">{site.phone}</a>
            <br />
            <a href={`mailto:${site.email}`} className="link">{site.email}</a>
          </address>
          <BookingForm
            minDay={isoDay(new Date(Date.now() + 86_400_000))}
            maxDay={isoDay(new Date(Date.now() + 90 * 86_400_000))}
            creation={creation}
            model={model}
          />
        </section>
      </main>
      <Footer />
    </>
  );
}
