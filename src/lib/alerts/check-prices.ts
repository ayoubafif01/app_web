import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { chunk, getItems, MAX_ITEMS_PER_REQUEST, type AmazonItem } from "@/lib/amazon/creators-api";
import { affiliateUrl } from "@/lib/amazon/affiliate";
import { sendPriceDropEmail } from "@/lib/email";
import { signAlertId } from "@/lib/alerts/link-token";
import { decideAlert, isProductDue } from "@/lib/alerts/rules";
import { env } from "@/lib/env";

type AlertRow = {
  id: string;
  target_price: number;
  active: boolean;
  last_notified_at: string | null;
  last_notified_price: number | null;
  profiles: { email: string; plan: string } | null;
};
type ProductRow = {
  id: number;
  marketplace: string;
  asin: string;
  title: string | null;
  image_url: string | null;
  lowest_price: number | null;
  last_checked_at: string | null;
  alerts: AlertRow[];
};

export type CheckReport = {
  productsDue: number;
  productsChecked: number;
  priceErrors: number;
  emailsSent: number;
  emailErrors: number;
  durationMs: number;
};

/** Pause entre deux appels à l'API Amazon (limite d'environ 1 appel par seconde). */
const DELAY_BETWEEN_CALLS_MS = 1100;
/** Nombre maximum d'appels par passage, pour rester sous la durée max d'une fonction Vercel. */
const MAX_CALLS_PER_RUN = 40;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Le cœur du service : vérifie les prix des produits suivis et envoie les alertes.
 * Appelé toutes les heures par GitHub Actions (voir .github/workflows/check-prices.yml).
 */
export async function checkPrices(now = Date.now()): Promise<CheckReport> {
  const started = Date.now();
  const db = createAdminClient();

  const { data, error } = await db
    .from("products")
    .select(
      "id, marketplace, asin, title, image_url, lowest_price, last_checked_at, alerts!inner(id, target_price, active, last_notified_at, last_notified_price, profiles(email, plan))",
    )
    .eq("alerts.active", true)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .returns<ProductRow[]>();
  if (error) throw new Error(`Lecture des produits impossible : ${error.message}`);

  const due = (data ?? []).filter((p) =>
    isProductDue(
      p.last_checked_at,
      p.alerts.some((a) => a.profiles?.plan === "premium"),
      now,
    ),
  );
  const toCheck = due.slice(0, MAX_CALLS_PER_RUN * MAX_ITEMS_PER_REQUEST);

  const report: CheckReport = {
    productsDue: due.length,
    productsChecked: 0,
    priceErrors: 0,
    emailsSent: 0,
    emailErrors: 0,
    durationMs: 0,
  };

  const batches = chunk(toCheck, MAX_ITEMS_PER_REQUEST);
  for (const [i, batch] of batches.entries()) {
    if (i > 0) await sleep(DELAY_BETWEEN_CALLS_MS);
    const checkedAt = new Date().toISOString();

    let byAsin = new Map<string, AmazonItem>();
    let batchErrors = new Map<string, string>();
    try {
      const result = await getItems(batch.map((p) => p.asin));
      byAsin = new Map(result.items.map((it) => [it.asin, it]));
      batchErrors = new Map(result.errors.filter((e) => e.asin).map((e) => [e.asin!, e.message]));
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.error(`[verif-prix] lot ${i + 1} en échec : ${message}`);
      for (const p of batch) batchErrors.set(p.asin, message);
    }

    for (const product of batch) {
      const item = byAsin.get(product.asin);
      if (!item) {
        report.priceErrors++;
        await db
          .from("products")
          .update({ last_checked_at: checkedAt, last_error: batchErrors.get(product.asin) ?? "Produit introuvable" })
          .eq("id", product.id);
        continue;
      }

      report.productsChecked++;
      const lowest =
        item.price !== null && (product.lowest_price === null || item.price < Number(product.lowest_price))
          ? item.price
          : product.lowest_price;
      await db
        .from("products")
        .update({
          title: item.title ?? product.title,
          image_url: item.imageUrl ?? product.image_url,
          current_price: item.price,
          currency: item.currency ?? "EUR",
          available: item.available,
          lowest_price: lowest,
          last_checked_at: checkedAt,
          last_error: null,
        })
        .eq("id", product.id);
      if (item.price !== null) {
        await db.from("price_history").insert({ product_id: product.id, price: item.price, checked_at: checkedAt });
      }

      for (const alert of product.alerts) {
        const decision = decideAlert(
          {
            active: alert.active,
            targetPrice: Number(alert.target_price),
            lastNotifiedAt: alert.last_notified_at,
            lastNotifiedPrice: alert.last_notified_price === null ? null : Number(alert.last_notified_price),
          },
          item.price,
          item.available,
          now,
        );
        if (decision === "rearm") {
          await db.from("alerts").update({ last_notified_price: null }).eq("id", alert.id);
        } else if (decision === "notify" && alert.profiles?.email && item.price !== null) {
          try {
            const result = await sendPriceDropEmail({
              to: alert.profiles.email,
              productTitle: item.title ?? product.title ?? product.asin,
              imageUrl: item.imageUrl ?? product.image_url,
              price: item.price,
              targetPrice: Number(alert.target_price),
              buyUrl: affiliateUrl(product.asin, product.marketplace),
              disableUrl: `${env.siteUrl}/api/alertes/${alert.id}/desactiver?token=${signAlertId(alert.id)}`,
            });
            // Sans service d'e-mail configuré, on ne marque pas l'alerte comme envoyée :
            // elle partira dès que RESEND_API_KEY sera renseignée.
            if (result.sent) {
              report.emailsSent++;
              await db
                .from("alerts")
                .update({ last_notified_at: checkedAt, last_notified_price: item.price })
                .eq("id", alert.id);
            }
          } catch (e) {
            report.emailErrors++;
            console.error(`[verif-prix] alerte ${alert.id} : ${e instanceof Error ? e.message : e}`);
          }
        }
      }
    }
  }

  report.durationMs = Date.now() - started;
  return report;
}
