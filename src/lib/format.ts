const TZ = "Europe/Paris";

export function euros(cents: number | null | undefined): string {
  if (cents == null) return "à définir";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/** "lundi 30 novembre" */
export function longDate(d: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(d);
}

/** "30/11/2026" */
export function shortDate(d: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ }).format(d);
}

/** "14h30" */
export function hour(d: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { hour: "numeric", minute: "2-digit", timeZone: TZ })
    .format(d)
    .replace(":", "h");
}

/** "2026-11-30" à l'heure de Paris, pour comparer des jours et remplir un input date. */
export function isoDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

/** Convertit un jour "AAAA-MM-JJ" et une heure "HH:MM" de Paris en Date UTC. */
export function parisDate(day: string, time: string): Date {
  const guess = new Date(`${day}T${time}:00Z`);
  const shown = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(guess);
  const [h, m] = shown.split(":").map(Number);
  const [wh, wm] = time.split(":").map(Number);
  return new Date(guess.getTime() - ((h - wh) * 60 + (m - wm)) * 60_000);
}

/** "Bleu marine à carreaux" → "bleu-marine-a-carreaux" : identifiant public et nom de fichier. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
