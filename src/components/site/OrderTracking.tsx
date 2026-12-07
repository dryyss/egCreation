import Link from "next/link";
import { ORDER_STEPS, type OrderStep } from "@/lib/constants";
import { euros, hour, longDate } from "@/lib/format";

/** Les étapes telles qu'on les annonce au client (côté atelier : ORDER_STEPS). */
const CLIENT_STEPS: Record<OrderStep, { label: string; text: string }> = {
  mesures: { label: "Mesures prises", text: "Vos mesures sont prises. La commande part en fabrication." },
  fabrication: { label: "En fabrication", text: "Votre pièce est en cours de confection." },
  essayage: { label: "Essayage prêt", text: "Votre pièce vous attend pour l'essayage. Prenez rendez-vous avec l'atelier." },
  pret: { label: "À retirer", text: "Votre pièce est terminée. Vous pouvez venir la retirer à l'atelier." },
  livre: { label: "Livrée", text: "Commande livrée. Merci de votre confiance." },
};
const STEPS = Object.keys(ORDER_STEPS) as OrderStep[];

export type TrackedOrder = {
  id: string;
  piece: string;
  fabricLabel: string;
  step: string;
  fittingAt: Date | null;
  priceCents: number | null;
  depositCents: number | null;
  paidCents: number;
  stripeUrl: string | null;
};

/** Suivi d'une commande dans l'espace client : où en est la pièce, l'essayage, ce qu'il reste à régler. */
export function OrderTracking({ order }: { order: TrackedOrder }) {
  const current = Math.max(0, STEPS.indexOf(order.step as OrderStep));
  const step = CLIENT_STEPS[STEPS[current]];
  const remaining = order.priceCents == null ? null : Math.max(0, order.priceCents - order.paidCents);
  const depositDue = order.depositCents != null && order.paidCents < order.depositCents;

  return (
    <li className="flex flex-col gap-5 border border-line bg-ink p-4 lg:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-2xl break-words lg:text-[28px]">{order.piece}</h3>
        <p className="text-[15px] text-silver">{order.fabricLabel}</p>
      </div>

      <ol className="grid grid-cols-5 gap-1.5" aria-label={`Avancement : ${step.label}, étape ${current + 1} sur ${STEPS.length}`}>
        {STEPS.map((id, i) => (
          <li key={id} aria-current={i === current ? "step" : undefined} className="flex flex-col gap-2">
            <span aria-hidden="true" className={`h-1 ${i <= current ? "bg-gold" : "bg-line"}`} />
            <span className={`text-[13px] leading-tight max-sm:sr-only ${i === current ? "font-medium text-gold" : i < current ? "text-white" : "text-silver"}`}>
              {CLIENT_STEPS[id].label}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-1">
        <p className="eyebrow text-gold">{step.label}</p>
        <p className="text-[17px] leading-normal">{step.text}</p>
        {order.fittingAt && current <= STEPS.indexOf("essayage") ? (
          <p className="text-[17px]">
            Essayage prévu {longDate(order.fittingAt)} à {hour(order.fittingAt)}.
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4 text-[15px] text-silver">
        <p>
          {remaining == null
            ? "Prix à confirmer avec l'atelier"
            : remaining === 0
              ? "Commande réglée"
              : `Déjà réglé : ${euros(order.paidCents)}. Reste à régler : ${euros(remaining)}`}
        </p>
        {depositDue && order.stripeUrl ? (
          <a href={order.stripeUrl} className="btn btn-gold">
            Régler l&apos;acompte en ligne
          </a>
        ) : STEPS[current] === "essayage" && !order.fittingAt ? (
          <Link href="/#rdv" className="btn btn-gold">
            Réserver l&apos;essayage
          </Link>
        ) : null}
      </div>
    </li>
  );
}
