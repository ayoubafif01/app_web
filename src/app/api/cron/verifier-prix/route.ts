import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { checkPrices } from "@/lib/alerts/check-prices";
import { env } from "@/lib/env";

export const maxDuration = 300;

function isAuthorized(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${env.cronSecret}`;
  if (!env.cronSecret || header.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}

/** Lancé toutes les heures par GitHub Actions. Protégé par CRON_SECRET. */
async function handler(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    const report = await checkPrices();
    console.info("[verif-prix]", JSON.stringify(report));
    return NextResponse.json({ ok: true, ...report });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[verif-prix] échec :", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
