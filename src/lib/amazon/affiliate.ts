import { env } from "@/lib/env";

/** Lien produit avec ton identifiant Partenaires Amazon (le « tag »). */
export function affiliateUrl(asin: string, marketplace = env.amazonMarketplace, tag = env.amazonPartnerTag) {
  const url = new URL(`https://${marketplace}/dp/${asin}`);
  if (tag) url.searchParams.set("tag", tag);
  return url.toString();
}

/** Mention obligatoire du programme Partenaires Amazon. */
export const AMAZON_DISCLOSURE =
  "En tant que Partenaire Amazon, nous réalisons un bénéfice sur les achats remplissant les conditions requises.";
