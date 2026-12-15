import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe, isActiveSubscription } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

/** Stripe prévient ici quand un abonnement commence, change ou s'arrête. */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || !env.stripeWebhookSecret) {
    return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, env.stripeWebhookSecret);
  } catch (e) {
    return NextResponse.json({ error: `Signature invalide : ${e instanceof Error ? e.message : e}` }, { status: 400 });
  }

  const db = createAdminClient();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = session.client_reference_id;
    const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
    if (userId && customerId) {
      await db.from("profiles").update({ plan: "premium", stripe_customer_id: customerId }).eq("id", userId);
    }
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object;
    const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const premium = event.type !== "customer.subscription.deleted" && isActiveSubscription(sub.status);
    const userId = sub.metadata?.user_id;
    const query = db.from("profiles").update({ plan: premium ? "premium" : "free", stripe_customer_id: customerId });
    await (userId ? query.eq("id", userId) : query.eq("stripe_customer_id", customerId));
  }

  return NextResponse.json({ received: true });
}
