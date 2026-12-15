import { describe, expect, it } from "vitest";
import { decideAlert, isProductDue, RENOTIFY_AFTER_MS, type AlertState } from "@/lib/alerts/rules";

const now = Date.parse("2026-12-15T12:00:00Z");
const base: AlertState = { active: true, targetPrice: 50, lastNotifiedAt: null, lastNotifiedPrice: null };

describe("decideAlert", () => {
  it("prévient quand le prix passe sous la cible", () => {
    expect(decideAlert(base, 49.99, true, now)).toBe("notify");
    expect(decideAlert(base, 50, true, now)).toBe("notify");
  });
  it("ne fait rien au-dessus de la cible", () => {
    expect(decideAlert(base, 50.01, true, now)).toBe("none");
  });
  it("ignore les alertes en pause, les prix absents et les produits indisponibles", () => {
    expect(decideAlert({ ...base, active: false }, 10, true, now)).toBe("none");
    expect(decideAlert(base, null, true, now)).toBe("none");
    expect(decideAlert(base, 10, false, now)).toBe("none");
  });
  it("ne renvoie pas d'alerte au même prix tout de suite", () => {
    const notified = { ...base, lastNotifiedAt: new Date(now - 3_600_000).toISOString(), lastNotifiedPrice: 45 };
    expect(decideAlert(notified, 45, true, now)).toBe("none");
  });
  it("prévient à nouveau si le prix baisse encore", () => {
    const notified = { ...base, lastNotifiedAt: new Date(now - 3_600_000).toISOString(), lastNotifiedPrice: 45 };
    expect(decideAlert(notified, 44.99, true, now)).toBe("notify");
  });
  it("rappelle au bout d'une semaine", () => {
    const notified = { ...base, lastNotifiedAt: new Date(now - RENOTIFY_AFTER_MS).toISOString(), lastNotifiedPrice: 45 };
    expect(decideAlert(notified, 45, true, now)).toBe("notify");
  });
  it("se réarme quand le prix remonte", () => {
    const notified = { ...base, lastNotifiedAt: new Date(now).toISOString(), lastNotifiedPrice: 45 };
    expect(decideAlert(notified, 60, true, now)).toBe("rearm");
  });
});

describe("isProductDue", () => {
  it("vérifie un produit jamais vérifié", () => {
    expect(isProductDue(null, false, now)).toBe(true);
  });
  it("attend 12 h pour les comptes gratuits et 1 h en Premium", () => {
    const twoHoursAgo = new Date(now - 2 * 3_600_000).toISOString();
    expect(isProductDue(twoHoursAgo, false, now)).toBe(false);
    expect(isProductDue(twoHoursAgo, true, now)).toBe(true);
    const twelveHoursAgo = new Date(now - 12 * 3_600_000).toISOString();
    expect(isProductDue(twelveHoursAgo, false, now)).toBe(true);
  });
});
