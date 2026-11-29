import type { Metadata } from "next";
import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import { appBaseUrl } from "@/lib/stripe";
import "./globals.css";

const display = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-text", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl()),
  title: {
    default: "E-G Création, tailleur sur mesure et retouches à Paris 8e",
    template: "%s | E-G Création",
  },
  description:
    "Costumes, smokings et chemises sur mesure pour hommes et femmes, atelier de retouches. 40 ans de métier, à l'atelier rue de Ponthieu ou à votre domicile.",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "E-G Création",
    images: ["/images/univers/marie-costume-rouille.jpg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${text.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
