import type { Metadata } from "next";
import { AMAZON_DISCLOSURE } from "@/lib/amazon/affiliate";

export const metadata: Metadata = { title: "Mentions légales" };

// ⚠️ À compléter avec tes informations avant la mise en ligne (obligatoire en France).
export default function Page() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-slate-700">
      <h1 className="text-2xl font-bold text-slate-900">Mentions légales</h1>
      <h2 className="text-lg font-semibold text-slate-900">Éditeur du site</h2>
      <p>
        [Ton nom ou ta société] · [Statut, par exemple micro-entreprise] · SIRET : [numéro] · Adresse : [adresse] ·
        Contact : [adresse e-mail]
      </p>
      <h2 className="text-lg font-semibold text-slate-900">Hébergement</h2>
      <p>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.</p>
      <h2 className="text-lg font-semibold text-slate-900">Liens affiliés</h2>
      <p>
        {AMAZON_DISCLOSURE} Les liens vers Amazon présents sur ce site et dans nos e-mails sont des liens affiliés. Les
        prix affichés sont donnés à titre indicatif et peuvent changer à tout moment : seul le prix affiché sur Amazon au
        moment de l&apos;achat fait foi.
      </p>
      <p>Amazon et le logo Amazon sont des marques d&apos;Amazon.com, Inc. ou de ses filiales.</p>
    </article>
  );
}
