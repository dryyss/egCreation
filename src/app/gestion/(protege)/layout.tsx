import type { Metadata } from "next";
import { Nav } from "@/components/gestion/Nav";
import { requireAdmin } from "@/lib/auth0";

// Données du jour, jamais mises en cache ni pré-rendues à la construction.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Outil de gestion", template: "%s | Gestion E-G Création" },
  robots: { index: false, follow: false },
};

export default async function GestionLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-paper md:flex">
      <Nav demo={admin.demo} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:p-8">{children}</main>
    </div>
  );
}
