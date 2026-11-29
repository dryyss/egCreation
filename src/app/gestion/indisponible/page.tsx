import type { Metadata } from "next";
import Link from "next/link";

// Cible des redirections de requireAdmin : cette page reste hors du layout protégé et ne l'appelle pas.
export const metadata: Metadata = {
  title: "Outil de gestion indisponible",
  robots: { index: false, follow: false },
};

export default async function UnavailablePage({ searchParams }: { searchParams: Promise<{ raison?: string }> }) {
  const { raison } = await searchParams;
  const denied = raison === "acces";

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-16">
      <div className="flex w-full max-w-xl flex-col items-start gap-5 border border-rule bg-white p-6 sm:p-10">
        <p className="eyebrow text-slate">E-G Création, outil de gestion</p>
        {denied ? (
          <>
            <h1 className="text-3xl leading-tight">Ce compte n'a pas accès à l'outil de gestion</h1>
            <p className="text-body">
              L'outil est réservé à l'atelier. Déconnectez-vous, puis reconnectez-vous avec l'adresse e-mail autorisée.
            </p>
            <a href="/auth/logout" className="btn btn-ink">
              Se déconnecter
            </a>
          </>
        ) : (
          <>
            <h1 className="text-3xl leading-tight">L'outil de gestion n'est pas encore configuré</h1>
            <p className="text-body">
              La connexion sécurisée de l'atelier n'est pas encore en place. L'outil s'ouvrira dès qu'elle sera
              activée.
            </p>
          </>
        )}
        <Link href="/" className="link inline-flex min-h-11 items-center">
          Retour au site
        </Link>
      </div>
    </main>
  );
}
