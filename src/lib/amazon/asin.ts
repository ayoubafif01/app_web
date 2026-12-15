const ASIN_RE = /^[A-Z0-9]{10}$/;

/** Domaines Amazon acceptés. Pour ajouter un pays : ajoute son domaine ici et gère la boutique dans creators-api.ts. */
export const SUPPORTED_AMAZON_HOSTS = ["amazon.fr"];
export const SHORT_LINK_HOSTS = ["amzn.eu", "amzn.to", "a.co"];

export function isValidAsin(value: string) {
  return ASIN_RE.test(value);
}

function hostMatches(host: string, domains: string[]) {
  const h = host.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  return domains.some((d) => h === d || h.endsWith(`.${d}`));
}

export function isShortLink(input: string) {
  try {
    const url = new URL(input.trim());
    return hostMatches(url.hostname, SHORT_LINK_HOSTS);
  } catch {
    return false;
  }
}

/**
 * Extrait l'ASIN (identifiant produit Amazon à 10 caractères) d'un lien Amazon
 * ou d'un ASIN collé directement. Renvoie null si rien n'est trouvé.
 */
export function extractAsin(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  const upper = raw.toUpperCase();
  if (isValidAsin(upper)) return upper;

  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (!hostMatches(url.hostname, SUPPORTED_AMAZON_HOSTS)) return null;

  const patterns = [
    /\/dp\/([A-Z0-9]{10})(?:[/?]|$)/i,
    /\/gp\/product\/([A-Z0-9]{10})(?:[/?]|$)/i,
    /\/gp\/aw\/d\/([A-Z0-9]{10})(?:[/?]|$)/i,
    /\/exec\/obidos\/ASIN\/([A-Z0-9]{10})(?:[/?]|$)/i,
    /\/o\/ASIN\/([A-Z0-9]{10})(?:[/?]|$)/i,
  ];
  for (const re of patterns) {
    const m = url.pathname.match(re);
    if (m) return m[1].toUpperCase();
  }
  const q = url.searchParams.get("asin") ?? url.searchParams.get("ASIN");
  if (q && isValidAsin(q.toUpperCase())) return q.toUpperCase();
  return null;
}

/**
 * Suit un lien court (amzn.eu/…) pour retrouver le lien complet.
 * On ne lit que l'en-tête de redirection, pas la page produit.
 */
export async function resolveShortLink(input: string, maxHops = 3): Promise<string> {
  let current = input.trim();
  for (let i = 0; i < maxHops; i++) {
    if (!isShortLink(current)) return current;
    const res = await fetch(current, { method: "HEAD", redirect: "manual" });
    const location = res.headers.get("location");
    if (!location) return current;
    current = new URL(location, current).toString();
  }
  return current;
}
