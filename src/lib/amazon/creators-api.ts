import { env, isAmazonConfigured } from "@/lib/env";

/**
 * Client minimal pour la Creators API d'Amazon (remplaçante de la PA-API 5).
 * Doc : https://affiliate-program.amazon.com/creatorsapi/docs/en-us/get-started/using-curl
 *
 * - Jeton OAuth2 (client_credentials), valable 1 heure, mis en cache en mémoire.
 * - GetItems : jusqu'à 10 ASIN par appel.
 */

export type AmazonItem = {
  asin: string;
  title: string | null;
  imageUrl: string | null;
  price: number | null;
  currency: string | null;
  available: boolean;
  detailPageUrl: string | null;
};

export type GetItemsResult = {
  items: AmazonItem[];
  /** ASIN que l'API n'a pas pu renvoyer, avec le message d'erreur. */
  errors: { asin: string | null; message: string }[];
};

const API_HOST = "https://creatorsapi.amazon";
export const MAX_ITEMS_PER_REQUEST = 10;

const TOKEN_ENDPOINTS: Record<string, string> = {
  "2.1": "https://creatorsapi.auth.us-east-1.amazoncognito.com/oauth2/token",
  "2.2": "https://creatorsapi.auth.eu-south-2.amazoncognito.com/oauth2/token",
  "2.3": "https://creatorsapi.auth.us-west-2.amazoncognito.com/oauth2/token",
  "3.1": "https://api.amazon.com/auth/o2/token",
  "3.2": "https://api.amazon.co.uk/auth/o2/token",
  "3.3": "https://api.amazon.co.jp/auth/o2/token",
};

export const GET_ITEMS_RESOURCES = [
  "itemInfo.title",
  "images.primary.medium",
  "offersV2.listings.price",
  "offersV2.listings.availability",
  "offersV2.listings.isBuyBoxWinner",
];

let cachedToken: { value: string; expiresAt: number; version: string } | null = null;

async function getAccessToken(): Promise<string> {
  const version = env.amazonCredentialVersion;
  if (cachedToken && cachedToken.version === version && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.value;
  }
  const endpoint = TOKEN_ENDPOINTS[version];
  if (!endpoint) throw new Error(`Version de clé Amazon inconnue : ${version}`);

  const isLwa = version.startsWith("3.");
  const body = {
    grant_type: "client_credentials",
    client_id: env.amazonCredentialId,
    client_secret: env.amazonCredentialSecret,
    scope: isLwa ? "creatorsapi::default" : "creatorsapi/default",
  };
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": isLwa ? "application/json" : "application/x-www-form-urlencoded" },
    body: isLwa ? JSON.stringify(body) : new URLSearchParams(body).toString(),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Connexion à l'API Amazon refusée (${res.status}) : ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    version,
  };
  return data.access_token;
}

type RawListing = {
  isBuyBoxWinner?: boolean;
  price?: { money?: { amount?: number; currency?: string } };
  availability?: { type?: string };
};
type RawItem = {
  asin?: string;
  detailPageURL?: string;
  itemInfo?: { title?: { displayValue?: string } };
  images?: { primary?: { medium?: { url?: string }; large?: { url?: string } } };
  offersV2?: { listings?: RawListing[] } | null;
};
type RawResponse = {
  itemsResult?: { items?: RawItem[] };
  errors?: { code?: string; message?: string }[];
};

/** Transforme la réponse brute de l'API en objets simples. Exporté pour les tests. */
export function parseGetItemsResponse(raw: RawResponse, requested: string[]): GetItemsResult {
  const items: AmazonItem[] = (raw.itemsResult?.items ?? []).map((it) => {
    const listings = it.offersV2?.listings ?? [];
    const listing = listings.find((l) => l.isBuyBoxWinner) ?? listings[0];
    const amount = listing?.price?.money?.amount;
    const availability = listing?.availability?.type;
    return {
      asin: (it.asin ?? "").toUpperCase(),
      title: it.itemInfo?.title?.displayValue ?? null,
      imageUrl: it.images?.primary?.medium?.url ?? it.images?.primary?.large?.url ?? null,
      price: typeof amount === "number" ? amount : null,
      currency: listing?.price?.money?.currency ?? null,
      available: typeof amount === "number" && availability !== "OUT_OF_STOCK",
      detailPageUrl: it.detailPageURL ?? null,
    };
  });

  const found = new Set(items.map((i) => i.asin));
  const errors: GetItemsResult["errors"] = [];
  for (const e of raw.errors ?? []) {
    const asin = requested.find((a) => e.message?.includes(a)) ?? null;
    errors.push({ asin, message: e.message ?? e.code ?? "Erreur inconnue" });
  }
  for (const asin of requested) {
    if (!found.has(asin) && !errors.some((e) => e.asin === asin)) {
      errors.push({ asin, message: "Produit introuvable" });
    }
  }
  return { items, errors };
}

/** Faux prix stables dans le temps, pour tester l'app sans clé Amazon. */
export function mockItems(asins: string[], now = Date.now()): GetItemsResult {
  const items = asins.map((asin) => {
    let hash = 0;
    for (const ch of asin) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const base = 20 + (hash % 280);
    const hourBucket = Math.floor(now / 3_600_000);
    const wave = Math.sin((hourBucket + (hash % 24)) / 6); // varie au fil des heures
    const price = Math.round(base * (1 + 0.15 * wave) * 100) / 100;
    return {
      asin,
      title: `Produit de démonstration ${asin}`,
      imageUrl: null,
      price,
      currency: "EUR",
      available: true,
      detailPageUrl: `https://${env.amazonMarketplace}/dp/${asin}`,
    };
  });
  return { items, errors: [] };
}

export function shouldUseMockPrices() {
  return env.amazonMock || (!isAmazonConfigured() && process.env.NODE_ENV !== "production");
}

/** Demande à Amazon les infos et le prix de 1 à 10 produits. */
export async function getItems(asins: string[]): Promise<GetItemsResult> {
  const unique = [...new Set(asins.map((a) => a.toUpperCase()))];
  if (unique.length === 0) return { items: [], errors: [] };
  if (unique.length > MAX_ITEMS_PER_REQUEST) {
    throw new Error(`Maximum ${MAX_ITEMS_PER_REQUEST} produits par appel`);
  }
  if (shouldUseMockPrices()) return mockItems(unique);
  if (!isAmazonConfigured()) {
    throw new Error("L'API Amazon n'est pas configurée (AMAZON_CREDENTIAL_ID, AMAZON_CREDENTIAL_SECRET, AMAZON_PARTNER_TAG).");
  }

  const token = await getAccessToken();
  const version = env.amazonCredentialVersion;
  const res = await fetch(`${API_HOST}/catalog/v1/getItems`, {
    method: "POST",
    headers: {
      Authorization: version.startsWith("3.") ? `Bearer ${token}` : `Bearer ${token}, Version ${version}`,
      "Content-Type": "application/json",
      "x-marketplace": env.amazonMarketplace,
    },
    body: JSON.stringify({
      itemIds: unique,
      itemIdType: "ASIN",
      marketplace: env.amazonMarketplace,
      partnerTag: env.amazonPartnerTag,
      resources: GET_ITEMS_RESOURCES,
    }),
    cache: "no-store",
  });

  if (res.status === 401) cachedToken = null;
  const text = await res.text();
  let json: RawResponse;
  try {
    json = JSON.parse(text) as RawResponse;
  } catch {
    throw new Error(`Réponse illisible de l'API Amazon (${res.status}) : ${text.slice(0, 300)}`);
  }
  if (!res.ok && !json.itemsResult) {
    const msg = json.errors?.map((e) => e.message).join(" ; ") || text.slice(0, 300);
    throw new Error(`Erreur API Amazon (${res.status}) : ${msg}`);
  }
  return parseGetItemsResponse(json, unique);
}

export function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}
