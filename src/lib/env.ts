/**
 * Lecture centralisée des variables d'environnement.
 * Aucune variable n'est obligatoire au moment du build : chaque fonction
 * vérifie ce dont elle a besoin au moment où elle s'exécute.
 */

export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",

  amazonCredentialId: process.env.AMAZON_CREDENTIAL_ID ?? "",
  amazonCredentialSecret: process.env.AMAZON_CREDENTIAL_SECRET ?? "",
  amazonCredentialVersion: process.env.AMAZON_CREDENTIAL_VERSION ?? "3.2",
  amazonPartnerTag: process.env.AMAZON_PARTNER_TAG ?? "",
  amazonMarketplace: process.env.AMAZON_MARKETPLACE ?? "www.amazon.fr",
  /** "1" pour utiliser de faux prix (développement, démo). */
  amazonMock: process.env.AMAZON_MOCK === "1",

  resendApiKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "Alertes Prix <alertes@example.com>",

  cronSecret: process.env.CRON_SECRET ?? "",

  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  stripePriceMonthly: process.env.STRIPE_PRICE_MONTHLY ?? "",
  stripePriceYearly: process.env.STRIPE_PRICE_YEARLY ?? "",
};

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabasePublishableKey);
}

export function isStripeConfigured() {
  return Boolean(env.stripeSecretKey && env.stripePriceMonthly);
}

export function isAmazonConfigured() {
  return Boolean(env.amazonCredentialId && env.amazonCredentialSecret && env.amazonPartnerTag);
}
