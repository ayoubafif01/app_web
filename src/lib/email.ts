import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { AMAZON_DISCLOSURE } from "@/lib/amazon/affiliate";

export type PriceDropEmail = {
  to: string;
  productTitle: string;
  imageUrl: string | null;
  price: number;
  targetPrice: number;
  buyUrl: string;
  disableUrl: string;
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function renderPriceDropEmail(e: PriceDropEmail) {
  const title = escapeHtml(e.productTitle);
  const subject = `📉 ${formatPrice(e.price)} : ${e.productTitle.slice(0, 60)}`;
  const html = `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;background:#f6f7f9;padding:24px;color:#111">
<table role="presentation" width="100%" style="max-width:520px;margin:auto;background:#fff;border-radius:12px;padding:24px">
<tr><td>
<p style="font-size:14px;color:#555;margin:0 0 8px">Ton alerte de prix</p>
<h1 style="font-size:20px;margin:0 0 16px">Le prix a baissé !</h1>
${e.imageUrl ? `<img src="${escapeHtml(e.imageUrl)}" alt="" width="160" style="display:block;margin:0 auto 16px;max-width:160px">` : ""}
<p style="font-size:16px;margin:0 0 8px"><strong>${title}</strong></p>
<p style="font-size:16px;margin:0 0 20px">Prix actuel : <strong style="color:#0a7d32">${formatPrice(e.price)}</strong> (ta cible : ${formatPrice(e.targetPrice)})</p>
<p style="text-align:center;margin:0 0 24px"><a href="${escapeHtml(e.buyUrl)}" style="background:#ff9900;color:#111;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block">Voir sur Amazon</a></p>
<p style="font-size:12px;color:#777;margin:0 0 8px">Les prix changent vite : vérifie le prix sur Amazon avant d'acheter.</p>
<p style="font-size:12px;color:#777;margin:0 0 8px">${AMAZON_DISCLOSURE}</p>
<p style="font-size:12px;color:#777;margin:0"><a href="${escapeHtml(e.disableUrl)}" style="color:#777">Désactiver cette alerte</a></p>
</td></tr></table></body></html>`;
  const text = `Le prix a baissé : ${e.productTitle}
Prix actuel : ${formatPrice(e.price)} (ta cible : ${formatPrice(e.targetPrice)})
Voir sur Amazon : ${e.buyUrl}

${AMAZON_DISCLOSURE}
Désactiver cette alerte : ${e.disableUrl}`;
  return { subject, html, text };
}

export async function sendPriceDropEmail(e: PriceDropEmail) {
  const { subject, html, text } = renderPriceDropEmail(e);
  if (!env.resendApiKey) {
    console.info(`[e-mail non envoyé : RESEND_API_KEY manquant] à ${e.to} : ${subject}`);
    return { sent: false as const, reason: "RESEND_API_KEY manquant" };
  }
  const resend = new Resend(env.resendApiKey);
  const { error } = await resend.emails.send({ from: env.emailFrom, to: e.to, subject, html, text });
  if (error) throw new Error(`Envoi e-mail impossible : ${error.message}`);
  return { sent: true as const };
}
