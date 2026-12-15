export type Plan = "free" | "premium";

export const PLANS = {
  free: {
    name: "Gratuit",
    maxAlerts: 3,
    /** Délai minimum entre deux vérifications d'un produit suivi uniquement par des comptes gratuits. */
    checkIntervalHours: 12,
  },
  premium: {
    name: "Premium",
    maxAlerts: 100,
    checkIntervalHours: 1,
  },
} as const;

export const PREMIUM_PRICE_MONTHLY_EUR = 3;
export const PREMIUM_PRICE_YEARLY_EUR = 25;

export function maxAlertsFor(plan: Plan) {
  return PLANS[plan].maxAlerts;
}

export function canAddAlert(plan: Plan, currentCount: number) {
  return currentCount < maxAlertsFor(plan);
}
