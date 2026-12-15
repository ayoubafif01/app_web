import { PLANS } from "@/lib/plans";

export type AlertState = {
  active: boolean;
  targetPrice: number;
  lastNotifiedAt: string | null;
  lastNotifiedPrice: number | null;
};

export type AlertDecision = "notify" | "rearm" | "none";

/** On renvoie une alerte au même prix au plus une fois par semaine. */
export const RENOTIFY_AFTER_MS = 7 * 24 * 3_600_000;

/**
 * Décide quoi faire d'une alerte après une vérification de prix :
 * - "notify" : le prix est sous la cible, on prévient l'utilisateur ;
 * - "rearm"  : le prix est remonté au-dessus de la cible, on se prépare à prévenir à la prochaine baisse ;
 * - "none"   : rien à faire.
 */
export function decideAlert(
  alert: AlertState,
  price: number | null,
  available: boolean,
  now = Date.now(),
): AlertDecision {
  if (!alert.active || price === null || !available) return "none";

  if (price > alert.targetPrice) {
    return alert.lastNotifiedPrice !== null ? "rearm" : "none";
  }
  if (alert.lastNotifiedPrice === null) return "notify";
  // Nouvelle baisse depuis la dernière alerte (au moins 1 centime)
  if (price < alert.lastNotifiedPrice - 0.005) return "notify";
  const last = alert.lastNotifiedAt ? Date.parse(alert.lastNotifiedAt) : 0;
  return now - last >= RENOTIFY_AFTER_MS ? "notify" : "none";
}

/** Un produit est-il à revérifier maintenant ? */
export function isProductDue(lastCheckedAt: string | null, watchedByPremium: boolean, now = Date.now()) {
  if (!lastCheckedAt) return true;
  const hours = watchedByPremium ? PLANS.premium.checkIntervalHours : PLANS.free.checkIntervalHours;
  // 5 minutes de marge pour ne pas rater un passage du cron horaire
  return now - Date.parse(lastCheckedAt) >= hours * 3_600_000 - 5 * 60_000;
}
