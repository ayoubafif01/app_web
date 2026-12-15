import Link from "next/link";
import { PLANS, PREMIUM_PRICE_MONTHLY_EUR, PREMIUM_PRICE_YEARLY_EUR } from "@/lib/plans";

const steps = [
  { title: "Colle le lien", text: "Copie le lien d'un produit sur Amazon.fr et colle-le ici." },
  { title: "Choisis ton prix", text: "Par exemple : « préviens-moi sous 49 € »." },
  { title: "Reçois l'alerte", text: "On vérifie le prix pour toi et on t'envoie un e-mail dès qu'il baisse." },
];

const faq = [
  {
    q: "C'est vraiment gratuit ?",
    a: `Oui, jusqu'à ${PLANS.free.maxAlerts} alertes. Le site est financé par les commissions Amazon quand tu achètes via nos liens, sans aucun surcoût pour toi.`,
  },
  {
    q: "Ça marche pour quels sites ?",
    a: "Pour Amazon.fr pour l'instant. D'autres boutiques arriveront ensuite.",
  },
  {
    q: "Comment le prix est-il vérifié ?",
    a: "Via l'API officielle d'Amazon, toutes les 12 heures en gratuit et toutes les heures en Premium.",
  },
  {
    q: "Je peux arrêter une alerte ?",
    a: "Oui, à tout moment depuis ton tableau de bord ou en un clic depuis l'e-mail.",
  },
];

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-4 pt-16 pb-12 text-center sm:pt-24">
        <p className="mb-4 inline-block rounded-full bg-orange-100 px-3 py-1 text-sm font-medium text-orange-700">
          Gratuit · En français · Sans application
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
          Ne paie plus jamais trop cher sur Amazon
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          Choisis le prix que tu veux payer. On surveille le produit pour toi et on t&apos;envoie un e-mail dès que le
          prix descend.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/connexion"
            className="rounded-xl bg-orange-500 px-6 py-3 text-lg font-semibold text-white shadow hover:bg-orange-600"
          >
            Créer ma première alerte
          </Link>
          <a href="#comment" className="px-4 py-3 font-medium text-slate-700 hover:text-slate-900">
            Comment ça marche ?
          </a>
        </div>
      </section>

      <section id="comment" className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="mb-8 text-center text-2xl font-bold">Comment ça marche</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 font-bold text-white">
                {i + 1}
              </span>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-1 text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="tarifs" className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="mb-8 text-center text-2xl font-bold">Tarifs</h2>
        <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-semibold">Gratuit</h3>
            <p className="mt-2 text-3xl font-extrabold">0 €</p>
            <ul className="mt-4 space-y-2 text-slate-600">
              <li>✓ {PLANS.free.maxAlerts} alertes en même temps</li>
              <li>✓ Vérification toutes les {PLANS.free.checkIntervalHours} heures</li>
              <li>✓ Alertes par e-mail</li>
            </ul>
          </div>
          <div className="rounded-2xl border-2 border-orange-500 bg-white p-6">
            <h3 className="text-lg font-semibold">Premium</h3>
            <p className="mt-2 text-3xl font-extrabold">
              {PREMIUM_PRICE_MONTHLY_EUR} €<span className="text-base font-medium text-slate-500"> / mois</span>
            </p>
            <p className="text-sm text-slate-500">ou {PREMIUM_PRICE_YEARLY_EUR} € par an</p>
            <ul className="mt-4 space-y-2 text-slate-600">
              <li>✓ Jusqu&apos;à {PLANS.premium.maxAlerts} alertes</li>
              <li>✓ Vérification toutes les heures</li>
              <li>✓ Sans engagement, résiliable en un clic</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="mb-6 text-center text-2xl font-bold">Questions fréquentes</h2>
        <div className="space-y-3">
          {faq.map((f) => (
            <details key={f.q} className="rounded-xl border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer font-medium">{f.q}</summary>
              <p className="mt-2 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
