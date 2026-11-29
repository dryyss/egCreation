import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

/** Seul endroit où un paiement Stripe est porté au règlement d'une commande. */
export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Stripe n'est pas configuré", { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Signature absente", { status: 400 });

  // La signature porte sur le corps brut : ne pas le lire en JSON.
  const body = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status === "paid" && session.currency === "eur" && session.amount_total) {
      // Idempotent : la même mise à jour crédite la commande et efface l'identifiant de session,
      // si bien qu'un événement reçu une seconde fois ne trouve plus aucune ligne à créditer.
      const { count } = await db.order.updateMany({
        where: { stripeSessionId: session.id },
        data: { paidCents: { increment: session.amount_total }, stripeSessionId: null, stripeUrl: null },
      });
      if (count > 0) revalidatePath("/gestion", "layout");
    }
  }

  return Response.json({ received: true });
}
