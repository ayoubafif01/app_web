import type { Metadata } from "next";

export const metadata: Metadata = { title: "Politique de confidentialité" };

// ⚠️ À relire et compléter avant la mise en ligne.
export default function Page() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-slate-700">
      <h1 className="text-2xl font-bold text-slate-900">Politique de confidentialité</h1>
      <p>
        Nous collectons uniquement ce qui est nécessaire au service : ton adresse e-mail, les produits que tu suis et tes
        prix cibles. Ces données servent à t&apos;envoyer tes alertes de prix et ne sont jamais revendues.
      </p>
      <h2 className="text-lg font-semibold text-slate-900">Prestataires</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Supabase : base de données et connexion.</li>
        <li>Resend : envoi des e-mails.</li>
        <li>Stripe : paiement de l&apos;abonnement Premium (nous ne voyons jamais ta carte bancaire).</li>
        <li>Vercel : hébergement du site.</li>
      </ul>
      <h2 className="text-lg font-semibold text-slate-900">Tes droits</h2>
      <p>
        Tu peux supprimer tes alertes à tout moment depuis ton tableau de bord. Pour supprimer ton compte ou exercer tes
        droits (accès, rectification, effacement), écris à [adresse e-mail de contact].
      </p>
      <h2 className="text-lg font-semibold text-slate-900">Cookies</h2>
      <p>Le site n&apos;utilise que les cookies nécessaires à ta connexion. Aucun cookie publicitaire.</p>
    </article>
  );
}
