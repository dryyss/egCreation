import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

const NAV = [
  { href: "/#sur-mesure", label: "Sur-mesure" },
  { href: "/#modeles", label: "Modèles" },
  { href: "/conseil", label: "Trouver mon costume", featured: true },
  { href: "/mariage", label: "Mariage" },
  { href: "/retouches", label: "Retouches" },
];

export function Logo({ className = "h-11 sm:h-14" }: { className?: string }) {
  return (
    <Image
      src="/images/logo-eg-creation.png"
      alt="E-G Création"
      width={535}
      height={327}
      priority
      // Le logo est noir sur fond transparent : inversé pour les fonds sombres.
      className={`${className} w-auto invert`}
    />
  );
}

export function Header() {
  return (
    <header className="bg-ink text-white">
      <div className="bg-night text-sm text-silver">
        <div className="mx-auto flex max-w-[1200px] justify-between gap-x-6 px-6 py-2.5">
          <span>
            <span className="max-sm:hidden">Atelier : </span>
            {site.street}, Paris 8e<span className="max-md:hidden">. Déplacement à domicile sur rendez-vous.</span>
          </span>
          <a href={site.phoneHref} className="whitespace-nowrap text-gold hover:text-white">
            {site.phone}
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-4">
        <Link href="/" aria-label="E-G Création, accueil">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="order-3 -mx-6 w-[calc(100%+3rem)] overflow-x-auto px-6 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
          <ul className="flex gap-6 whitespace-nowrap sm:gap-7">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={`block py-3 hover:text-gold ${"featured" in n ? "text-gold" : ""}`}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/#rdv" className="btn btn-gold max-sm:min-h-11 max-sm:px-4">
          <span className="max-sm:hidden">Prendre&nbsp;</span>rendez-vous
        </Link>
      </div>
    </header>
  );
}
