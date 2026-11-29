import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales" };

// Les passages surlignés (<mark>) attendent les informations de l'entreprise.
export default function MentionsLegalesPage() {
  return (
    <PageShell eyebrow="Informations légales" title="Mentions légales">
      <Prose>
        <h2>Éditeur du site</h2>
        <p>
          {site.name}, <mark>forme juridique et nom de l'exploitant à compléter</mark>
          <br />
          {site.street}, {site.postalCode} {site.city}
          <br />
          SIRET : <mark>à compléter</mark>. Numéro de TVA : <mark>à compléter</mark>
          <br />
          Téléphone : {site.phone}. E-mail : {site.email}
          <br />
          Directeur de la publication : <mark>à compléter</mark>
        </p>
        <h2>Hébergement</h2>
        <p><mark>Nom, adresse et téléphone de l'hébergeur à compléter.</mark></p>
        <h2>Propriété intellectuelle</h2>
        <p>
          Les textes, photographies et créations présentés sur ce site appartiennent à {site.name} ou à leurs auteurs.
          Toute reproduction sans accord écrit est interdite.
        </p>
        <h2>Médiation de la consommation</h2>
        <p>
          En cas de litige, vous pouvez recourir gratuitement à un médiateur de la consommation :{" "}
          <mark>nom et coordonnées du médiateur à compléter</mark>.
        </p>
      </Prose>
    </PageShell>
  );
}
