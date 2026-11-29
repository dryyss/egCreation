"use client";

import { useState } from "react";

// Repères courants du métier, à ajuster avec les délais réels de l'atelier.
const MILESTONES = [
  { weeksBefore: 16, title: "Premier rendez-vous", text: "Choix du tissu, du modèle et prise de mesures." },
  { weeksBefore: 6, title: "Essayage", text: "Vous passez le costume, on règle les derniers détails." },
  { weeksBefore: 2, title: "Remise du costume", text: "Ajustements terminés, costume prêt, avec de la marge." },
];

const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function WeddingPlanner() {
  const [day, setDay] = useState("");
  const wedding = day ? new Date(`${day}T12:00:00Z`) : null;
  const valid = wedding && !Number.isNaN(wedding.getTime());
  const now = Date.now();

  return (
    <div className="flex flex-col gap-8 border border-rule bg-white p-6 sm:p-10">
      <label className="flex max-w-[320px] flex-col gap-2 font-medium">
        Date du mariage
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="field" />
      </label>
      {valid ? (
        <ol aria-live="polite" className="flex flex-col">
          {MILESTONES.map((m) => {
            const date = new Date(wedding.getTime() - m.weeksBefore * 7 * 86_400_000);
            const late = date.getTime() < now;
            return (
              <li key={m.title} className="grid gap-x-8 gap-y-1 border-t border-rule py-5 sm:grid-cols-[220px_1fr]">
                <p className="font-serif text-2xl">{late ? "Dès que possible" : `Avant le ${fmt.format(date)}`}</p>
                <div>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-body">{m.text}</p>
                </div>
              </li>
            );
          })}
          <li className="grid gap-x-8 border-t border-ink py-5 sm:grid-cols-[220px_1fr]">
            <p className="font-serif text-2xl text-gold italic">{fmt.format(wedding)}</p>
            <p className="font-medium">Le grand jour</p>
          </li>
        </ol>
      ) : (
        <p className="text-body">Indiquez la date : le calendrier de votre tenue s'affiche ici.</p>
      )}
      {valid && wedding.getTime() - now < 6 * 7 * 86_400_000 && (
        <p className="border-l-2 border-gold bg-paper p-4 text-body">
          Le délai est court. Appelez l'atelier : selon le tissu, une solution est souvent possible.
        </p>
      )}
    </div>
  );
}
