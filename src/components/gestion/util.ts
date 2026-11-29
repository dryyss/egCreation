import { hour, isoDay, longDate, parisDate } from "@/lib/format";

/** État renvoyé par toutes les server actions de l'outil de gestion. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
  /** Valeurs saisies, renvoyées en cas d'erreur pour ne rien faire retaper. */
  values?: Record<string, string>;
};
export type FormAction = (prev: FormState, formData: FormData) => Promise<FormState>;

/** Décale un jour "AAAA-MM-JJ" de n jours. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Minuit, heure de Paris, du jour "AAAA-MM-JJ". */
export function dayStart(day: string): Date {
  return parisDate(day, "00:00");
}

/** Lundi (heure de Paris) de la semaine du jour donné. */
export function weekStart(day: string): string {
  const dow = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, -((dow + 6) % 7));
}

/** "14:30" à l'heure de Paris, pour remplir un input time. */
export function isoTime(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
}

/** "Aujourd'hui, 11h00", "Demain, 9h30" ou "jeudi 3 décembre, 16h00". */
export function when(d: Date, now = new Date()): string {
  const today = isoDay(now);
  const day = isoDay(d);
  const label = day === today ? "Aujourd'hui" : day === addDays(today, 1) ? "Demain" : longDate(d);
  return `${label}, ${hour(d)}`;
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Libellé d'une valeur à choix, ou la valeur brute si elle est inconnue. */
export function labelOf(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

export type Tone = "wait" | "work" | "fit" | "done";

export const ORDER_TONE: Record<string, Tone> = {
  mesures: "wait",
  fabrication: "work",
  essayage: "fit",
  pret: "done",
  livre: "wait",
};
export const APPOINTMENT_TONE: Record<string, Tone> = {
  demande: "fit",
  confirme: "work",
  termine: "done",
  annule: "wait",
};
export const ALTERATION_TONE: Record<string, Tone> = {
  a_faire: "wait",
  en_cours: "work",
  pret: "fit",
  rendu: "done",
};

/** Libellés courts du lieu, côté tailleur (ceux de constants.ts s'adressent au client). */
export const PLACE_SHORT: Record<string, string> = { atelier: "Atelier", domicile: "À domicile" };

type Money = { priceCents: number | null; depositCents: number | null; paidCents: number };

export function paymentLabel(o: Money): string {
  if (o.priceCents != null && o.paidCents >= o.priceCents) return "Soldé";
  if (o.depositCents && o.paidCents >= o.depositCents) return "Acompte reçu";
  if (o.paidCents > 0) return "Acompte partiel";
  return "En attente";
}

/** Reste dû en centimes, ou null si le prix n'est pas encore fixé. */
export function remaining(o: Money): number | null {
  return o.priceCents == null ? null : Math.max(0, o.priceCents - o.paidCents);
}

export function fittingLabel(o: { fittingAt: Date | null; step: string }, now = new Date()): string {
  if (o.fittingAt) return when(o.fittingAt, now);
  return o.step === "pret" || o.step === "livre" ? "Fait" : "À planifier";
}
