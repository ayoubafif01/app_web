"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { extractAsin, isShortLink, resolveShortLink } from "@/lib/amazon/asin";
import { getItems } from "@/lib/amazon/creators-api";
import { canAddAlert, maxAlertsFor, type Plan } from "@/lib/plans";
import { formatPrice, parsePriceInput } from "@/lib/format";
import { env } from "@/lib/env";

export type AddAlertState = { status: "idle" | "ok" | "error"; message?: string };

async function getPlanAndActiveCount(userId: string) {
  const db = createAdminClient();
  const [{ data: profile }, { count }] = await Promise.all([
    db.from("profiles").select("plan").eq("id", userId).single(),
    db.from("alerts").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("active", true),
  ]);
  return { plan: (profile?.plan ?? "free") as Plan, activeCount: count ?? 0 };
}

export async function addAlert(_prev: AddAlertState, formData: FormData): Promise<AddAlertState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };

  let link = String(formData.get("url") ?? "").trim();
  const target = parsePriceInput(String(formData.get("prix") ?? ""));
  if (!link) return { status: "error", message: "Colle le lien d'un produit Amazon." };
  if (target === null) return { status: "error", message: "Indique un prix valide, par exemple 49,90." };

  if (isShortLink(link)) {
    try {
      link = await resolveShortLink(link);
    } catch {
      return { status: "error", message: "Ce lien court ne fonctionne pas. Colle le lien complet du produit." };
    }
  }
  const asin = extractAsin(link);
  if (!asin) {
    return {
      status: "error",
      message: "Ce lien ne ressemble pas à une page produit Amazon. Il doit contenir « /dp/ » suivi d'un code.",
    };
  }

  const { plan, activeCount } = await getPlanAndActiveCount(user.id);
  const db = createAdminClient();

  // Le produit est-il déjà suivi par quelqu'un ?
  let { data: product } = await db
    .from("products")
    .select("id, title, current_price")
    .eq("marketplace", env.amazonMarketplace)
    .eq("asin", asin)
    .maybeSingle();

  if (!product) {
    let item;
    try {
      const result = await getItems([asin]);
      item = result.items[0];
    } catch (e) {
      console.error("[ajout-alerte]", e);
      return { status: "error", message: "Amazon ne répond pas pour l'instant. Réessaie dans quelques minutes." };
    }
    if (!item) return { status: "error", message: "Produit introuvable sur Amazon.fr." };

    const now = new Date().toISOString();
    const { data: inserted, error } = await db
      .from("products")
      .upsert(
        {
          marketplace: env.amazonMarketplace,
          asin,
          title: item.title,
          image_url: item.imageUrl,
          current_price: item.price,
          currency: item.currency ?? "EUR",
          available: item.available,
          lowest_price: item.price,
          last_checked_at: now,
        },
        { onConflict: "marketplace,asin" },
      )
      .select("id, title, current_price")
      .single();
    if (error || !inserted) return { status: "error", message: "Enregistrement impossible. Réessaie." };
    product = inserted;
    if (item.price !== null) {
      await db.from("price_history").insert({ product_id: inserted.id, price: item.price, checked_at: now });
    }
  }

  const { data: existing } = await db
    .from("alerts")
    .select("id, active")
    .eq("user_id", user.id)
    .eq("product_id", product.id)
    .maybeSingle();

  if (!existing?.active && !canAddAlert(plan, activeCount)) {
    return {
      status: "error",
      message: `Tu as atteint la limite de ${maxAlertsFor(plan)} alertes. Passe en Premium ou désactive une alerte.`,
    };
  }

  const { error } = await db.from("alerts").upsert(
    {
      user_id: user.id,
      product_id: product.id,
      target_price: target,
      active: true,
      last_notified_at: null,
      last_notified_price: null,
    },
    { onConflict: "user_id,product_id" },
  );
  if (error) return { status: "error", message: "Enregistrement impossible. Réessaie." };

  revalidatePath("/tableau-de-bord");
  const current = product.current_price === null ? null : Number(product.current_price);
  const title = product.title ?? asin;
  if (current !== null && current <= target) {
    return {
      status: "ok",
      message: `Bonne nouvelle : « ${title} » est déjà à ${formatPrice(current)}, sous ta cible. Tu recevras l'e-mail à la prochaine vérification.`,
    };
  }
  return {
    status: "ok",
    message: `Alerte créée ! On te prévient dès que « ${title} » passe sous ${formatPrice(target)}.`,
  };
}

async function ownAlert(alertId: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data } = await createAdminClient()
    .from("alerts")
    .select("id, active")
    .eq("id", alertId)
    .eq("user_id", user.id)
    .maybeSingle();
  return data ? { user, alert: data } : null;
}

export async function deleteAlert(formData: FormData) {
  const found = await ownAlert(String(formData.get("id")));
  if (!found) return;
  await createAdminClient().from("alerts").delete().eq("id", found.alert.id);
  revalidatePath("/tableau-de-bord");
}

export async function toggleAlert(formData: FormData) {
  const found = await ownAlert(String(formData.get("id")));
  if (!found) return;
  if (!found.alert.active) {
    const { plan, activeCount } = await getPlanAndActiveCount(found.user.id);
    if (!canAddAlert(plan, activeCount)) return;
  }
  await createAdminClient()
    .from("alerts")
    .update({ active: !found.alert.active, last_notified_price: null, last_notified_at: null })
    .eq("id", found.alert.id);
  revalidatePath("/tableau-de-bord");
}

export async function updateTarget(formData: FormData) {
  const found = await ownAlert(String(formData.get("id")));
  const target = parsePriceInput(String(formData.get("prix") ?? ""));
  if (!found || target === null) return;
  await createAdminClient()
    .from("alerts")
    .update({ target_price: target, last_notified_price: null, last_notified_at: null })
    .eq("id", found.alert.id);
  revalidatePath("/tableau-de-bord");
}
