// Envoi d'e-mails par Resend (https://resend.com), sans dépendance : un simple appel HTTP.
// Tant que RESEND_API_KEY et MAIL_FROM ne sont pas renseignés, rien n'est envoyé et le site fonctionne comme avant.
import { site } from "./site";

export const isMailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/** Adresse qui reçoit les alertes de l'atelier (nouvelle demande de rendez-vous). */
export function atelierEmail(): string {
  return process.env.ATELIER_EMAIL || site.email;
}

const SIGNATURE = `\n\n${site.name}\n${site.street}, ${site.postalCode} ${site.city}\n${site.phone}`;

/** Envoie un e-mail en texte simple. Ne lève jamais d'erreur : un e-mail perdu ne doit pas bloquer l'atelier. */
export async function sendMail(mail: { to: string; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  if (!isMailConfigured) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [mail.to],
        subject: mail.subject,
        text: mail.text + SIGNATURE,
        reply_to: mail.replyTo ?? atelierEmail(),
      }),
    });
    if (!response.ok) console.error("Envoi d'e-mail refusé :", response.status, await response.text());
    return response.ok;
  } catch (error) {
    console.error("Envoi d'e-mail impossible :", error);
    return false;
  }
}
