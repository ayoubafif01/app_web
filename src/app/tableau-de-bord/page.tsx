import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { affiliateUrl } from "@/lib/amazon/affiliate";
import { formatDate, formatPrice } from "@/lib/format";
import { maxAlertsFor, PLANS, PREMIUM_PRICE_MONTHLY_EUR, PREMIUM_PRICE_YEARLY_EUR, type Plan } from "@/lib/plans";
import { isStripeConfigured, isSupabaseConfigured } from "@/lib/env";
import { Sparkline } from "@/components/sparkline";
import { AddAlertForm } from "./add-alert-form";
import { deleteAlert, toggleAlert, updateTarget } from "./actions";

export const metadata: Metadata = { title: "Mes alertes" };

type AlertWithProduct = {
  id: string;
  target_price: number;
  active: boolean;
  last_notified_at: string | null;
  created_at: string;
  products: {
    id: number;
    asin: string;
    marketplace: string;
    title: string | null;
    image_url: string | null;
    current_price: number | null;
    lowest_price: number | null;
    available: boolean;
    last_checked_at: string | null;
    last_error: string | null;
  } | null;
};

const paymentMessages: Record<string, { text: string; ok: boolean }> = {
  ok: { text: "Merci ! Ton compte Premium est actif (cela peut prendre quelques secondes).", ok: true },
  annule: { text: "Paiement annulé. Tu restes sur la formule gratuite.", ok: false },
  indisponible: { text: "Le paiement n'est pas encore disponible.", ok: false },
};

export default function DashboardPage({ searchParams }: PageProps<"/tableau-de-bord">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<p className="text-slate-500">Chargement de tes alertes…</p>}>
        <Dashboard searchParams={searchParams as Promise<{ paiement?: string }>} />
      </Suspense>
    </div>
  );
}

/** Prix des 30 derniers jours, regroupés par produit. */
async function loadPriceHistory(supabase: Awaited<ReturnType<typeof createClient>>, productIds: number[]) {
  const byProduct = new Map<number, number[]>();
  if (productIds.length === 0) return byProduct;
  const since = new Date(Date.now() - 30 * 24 * 3_600_000).toISOString();
  const { data } = await supabase
    .from("price_history")
    .select("product_id, price, checked_at")
    .in("product_id", productIds)
    .gte("checked_at", since)
    .order("checked_at", { ascending: true })
    .limit(5000);
  for (const row of data ?? []) {
    const list = byProduct.get(row.product_id) ?? [];
    list.push(Number(row.price));
    byProduct.set(row.product_id, list);
  }
  return byProduct;
}

async function Dashboard({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  // Lire les paramètres de l'URL rend la page dynamique (jamais figée au build).
  const { paiement } = await searchParams;
  // Supabase et l'historique lisent l'heure courante : on le signale à Next.js.
  await io();
  if (!isSupabaseConfigured()) {
    return (
      <p className="rounded-xl bg-amber-50 p-4 text-amber-800">
        La base de données n&apos;est pas encore configurée. Suis le guide du fichier README pour brancher Supabase.
      </p>
    );
  }
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");

  const supabase = await createClient();
  const [{ data: profile }, { data: alertsData }] = await Promise.all([
    supabase.from("profiles").select("plan, stripe_customer_id").eq("id", user.id).single(),
    supabase
      .from("alerts")
      .select(
        "id, target_price, active, last_notified_at, created_at, products(id, asin, marketplace, title, image_url, current_price, lowest_price, available, last_checked_at, last_error)",
      )
      .order("created_at", { ascending: false })
      .returns<AlertWithProduct[]>(),
  ]);
  const alerts = alertsData ?? [];
  const plan = (profile?.plan ?? "free") as Plan;
  const activeCount = alerts.filter((a) => a.active).length;
  const limit = maxAlertsFor(plan);

  const productIds = alerts.map((a) => a.products?.id).filter((id): id is number => typeof id === "number");
  const historyByProduct = await loadPriceHistory(supabase, productIds);

  const notice = paiement ? paymentMessages[paiement] : undefined;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mes alertes</h1>
          <p className="text-slate-600">
            Connecté en tant que {user.email} · Formule {PLANS[plan].name} · {activeCount}/{limit} alertes actives
          </p>
        </div>
        <form action="/auth/deconnexion" method="post">
          <button className="text-sm text-slate-500 underline hover:text-slate-900">Se déconnecter</button>
        </form>
      </div>

      {notice && (
        <p className={`rounded-xl p-4 ${notice.ok ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
          {notice.text}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-semibold">Nouvelle alerte</h2>
        <AddAlertForm disabled={activeCount >= limit} />
        {activeCount >= limit && (
          <p className="mt-3 text-sm text-amber-700">
            Limite atteinte. Désactive une alerte{plan === "free" ? " ou passe en Premium" : ""} pour en ajouter une.
          </p>
        )}
      </section>

      <section className="space-y-3">
        {alerts.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            Aucune alerte pour l&apos;instant. Colle un lien Amazon ci-dessus pour commencer.
          </p>
        )}
        {alerts.map((a) => {
          const p = a.products;
          if (!p) return null;
          const current = p.current_price === null ? null : Number(p.current_price);
          const target = Number(a.target_price);
          const below = current !== null && current <= target;
          return (
            <article
              key={a.id}
              className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center ${
                a.active ? "border-slate-200" : "border-slate-200 opacity-60"
              }`}
            >
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                {p.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" className="max-h-20 max-w-20 object-contain" />
                ) : (
                  <span className="text-2xl">📦</span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <a
                  href={affiliateUrl(p.asin, p.marketplace)}
                  target="_blank"
                  rel="noopener sponsored"
                  className="line-clamp-2 font-medium hover:text-orange-600"
                >
                  {p.title ?? p.asin}
                </a>
                <p className="text-sm">
                  Prix actuel :{" "}
                  <strong className={below ? "text-green-700" : ""}>{formatPrice(current)}</strong>
                  {" · "}Plus bas vu : {formatPrice(p.lowest_price === null ? null : Number(p.lowest_price))}
                  {!p.available && <span className="ml-2 text-amber-700">(indisponible)</span>}
                </p>
                <p className="text-xs text-slate-500">
                  Vérifié le {formatDate(p.last_checked_at)}
                  {a.last_notified_at && <> · Dernière alerte le {formatDate(a.last_notified_at)}</>}
                  {p.last_error && <span className="text-amber-700"> · {p.last_error}</span>}
                </p>
                <Sparkline points={historyByProduct.get(p.id) ?? []} target={target} />
              </div>
              <div className="flex flex-col gap-2 sm:w-56">
                <form action={updateTarget} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <label className="text-sm text-slate-600" htmlFor={`prix-${a.id}`}>
                    Cible
                  </label>
                  <input
                    id={`prix-${a.id}`}
                    name="prix"
                    defaultValue={target.toFixed(2).replace(".", ",")}
                    inputMode="decimal"
                    className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
                  />
                  <button className="text-sm font-medium text-orange-600 hover:underline">OK</button>
                </form>
                <div className="flex gap-3 text-sm">
                  <form action={toggleAlert}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-slate-600 hover:underline">{a.active ? "Mettre en pause" : "Réactiver"}</button>
                  </form>
                  <form action={deleteAlert}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-red-600 hover:underline">Supprimer</button>
                  </form>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {plan === "premium" ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>
              ⭐ Tu es <strong>Premium</strong> : jusqu&apos;à {PLANS.premium.maxAlerts} alertes, vérifiées toutes les heures.
            </p>
            {profile?.stripe_customer_id && (
              <form action="/api/stripe/portal" method="post">
                <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
                  Gérer mon abonnement
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">Passe en Premium</h2>
              <p className="text-slate-600">
                Jusqu&apos;à {PLANS.premium.maxAlerts} alertes et une vérification toutes les heures pour ne rater aucune
                promo.
              </p>
            </div>
            {isStripeConfigured() ? (
              <div className="flex gap-2">
                <form action="/api/stripe/checkout" method="post">
                  <input type="hidden" name="periode" value="mensuel" />
                  <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
                    {PREMIUM_PRICE_MONTHLY_EUR} € / mois
                  </button>
                </form>
                <form action="/api/stripe/checkout" method="post">
                  <input type="hidden" name="periode" value="annuel" />
                  <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                    {PREMIUM_PRICE_YEARLY_EUR} € / an
                  </button>
                </form>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Bientôt disponible.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
