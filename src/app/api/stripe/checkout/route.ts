import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { env, isStripeConfigured } from "@/lib/env";

/** Ouvre la page de paiement Stripe pour passer en Premium. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/connexion", request.url), { status: 303 });
  if (!isStripeConfigured()) {
    return NextResponse.redirect(new URL("/tableau-de-bord?paiement=indisponible", request.url), { status: 303 });
  }

  const form = await request.formData();
  const yearly = form.get("periode") === "annuel" && Boolean(env.stripePriceYearly);
  const price = yearly ? env.stripePriceYearly : env.stripePriceMonthly;

  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    client_reference_id: user.id,
    ...(profile?.stripe_customer_id ? { customer: profile.stripe_customer_id } : { customer_email: user.email }),
    subscription_data: { metadata: { user_id: user.id } },
    allow_promotion_codes: true,
    locale: "fr",
    success_url: `${env.siteUrl}/tableau-de-bord?paiement=ok`,
    cancel_url: `${env.siteUrl}/tableau-de-bord?paiement=annule`,
  });
  return NextResponse.redirect(session.url!, { status: 303 });
}
