import Link from "next/link";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-night text-[15px] text-silver">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <Logo className="h-14 self-start" />
          <p>Tailleur et retoucheur. Costumes, smokings et chemises sur mesure pour hommes et femmes.</p>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="font-sans text-sm font-medium tracking-[0.16em] text-white uppercase">L'atelier</h2>
          <address className="leading-7 not-italic">
            {site.street}
            <br />
            {site.postalCode} {site.city}
            <br />
            {site.hours}
            <br />
            <a href={site.phoneHref} className="hover:text-white">{site.phone}</a>
            <br />
            <a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a>
          </address>
        </div>
        <nav aria-label="Pied de page" className="flex flex-col gap-2">
          <h2 className="font-sans text-sm font-medium tracking-[0.16em] text-white uppercase">Le site</h2>
          <Link href="/#sur-mesure" className="hover:text-white">Le sur-mesure</Link>
          <Link href="/conseil" className="hover:text-white">Questionnaire conseil</Link>
          <Link href="/atelier" className="hover:text-white">Atelier de création</Link>
          <Link href="/mariage" className="hover:text-white">Mariage</Link>
          <Link href="/retouches" className="hover:text-white">Retouches et tarifs</Link>
          <Link href="/mon-espace" className="hover:text-white">Mon espace</Link>
        </nav>
        <div className="flex flex-col gap-2">
          <h2 className="font-sans text-sm font-medium tracking-[0.16em] text-white uppercase">Suivre l'atelier</h2>
          <a href={site.instagram} rel="noopener" className="hover:text-white">Instagram</a>
          <a href={site.facebook} rel="noopener" className="hover:text-white">Facebook</a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-x-10 gap-y-2 px-6 py-5 text-sm">
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            © {new Date().getFullYear()} {site.name}. Propulsé par
            <a
              href="https://magar-developpement.fr"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-2 text-gold hover:text-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel, rien à optimiser */}
              <img src="/images/magar-developpement.svg" alt="" width={30} height={21} className="h-[21px] w-auto" />
              Magar Développement
            </a>
          </span>
          <span className="flex flex-wrap gap-x-6 gap-y-1">
            <Link href="/mentions-legales" className="hover:text-white">Mentions légales</Link>
            <Link href="/cgv" className="hover:text-white">Conditions de vente</Link>
            <Link href="/confidentialite" className="hover:text-white">Confidentialité</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
