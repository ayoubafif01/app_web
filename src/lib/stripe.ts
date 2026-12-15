import "server-only";
import Stripe from "stripe";
import { env } from "@/lib/env";

let client: Stripe | null = null;

export function getStripe() {
  if (!env.stripeSecretKey) throw new Error("Stripe n'est pas configuré (STRIPE_SECRET_KEY).");
  client ??= new Stripe(env.stripeSecretKey);
  return client;
}

/** Statuts d'abonnement Stripe qui donnent accès au Premium. */
export function isActiveSubscription(status: string) {
  return status === "active" || status === "trialing" || status === "past_due";
}
