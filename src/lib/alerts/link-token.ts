import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/** Signature pour les liens « désactiver cette alerte » des e-mails (pas besoin d'être connecté). */
export function signAlertId(alertId: string, secret = env.cronSecret) {
  if (!secret) throw new Error("CRON_SECRET manquant");
  return createHmac("sha256", secret).update(`alert:${alertId}`).digest("base64url");
}

export function verifyAlertToken(alertId: string, token: string, secret = env.cronSecret) {
  if (!secret || !token) return false;
  const expected = Buffer.from(signAlertId(alertId, secret));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
