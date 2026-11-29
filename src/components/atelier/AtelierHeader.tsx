import Link from "next/link";
import type { Customer } from "@/lib/auth0";

const link = "py-3 text-gold underline underline-offset-4 hover:text-white";

/** En-tête commun à l'atelier de création et à l'espace client. */
export function AtelierHeader({ customer, current }: { customer: Customer; current: "atelier" | "espace" }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line px-4 py-3 lg:px-6 lg:py-4">
      <Link href="/" className="py-2 font-serif text-[26px] text-white">
        E-G <span className="text-gold">Création</span>
      </Link>
      <p className="eyebrow text-silver">
        {current === "atelier" ? "Atelier de création" : "Mes créations"}
      </p>
      <nav aria-label="Espace client" className="flex flex-wrap items-center gap-x-6 text-base">
        <span className="max-w-[16rem] truncate py-3 text-silver">{customer.name}</span>
        {current === "atelier" ? (
          <Link href="/mon-espace" className={link}>
            Mes créations
          </Link>
        ) : (
          <Link href="/atelier" className={link}>
            Atelier de création
          </Link>
        )}
        <Link href="/" className={link}>
          Retour au site
        </Link>
        {!customer.demo && (
          // Lien classique : la déconnexion passe par la route Auth0, sans préchargement.
          <a href="/auth/logout" className={link}>
            Se déconnecter
          </a>
        )}
      </nav>
    </header>
  );
}
