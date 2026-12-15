import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Alerte désactivée", robots: { index: false } };

async function Message({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return erreur ? (
    <>
      <h1 className="text-2xl font-bold">Lien invalide</h1>
      <p className="mt-2 text-slate-600">Ce lien ne fonctionne pas. Tu peux gérer tes alertes depuis ton tableau de bord.</p>
    </>
  ) : (
    <>
      <h1 className="text-2xl font-bold">Alerte désactivée</h1>
      <p className="mt-2 text-slate-600">Tu ne recevras plus d&apos;e-mail pour ce produit. Tu peux la réactiver à tout moment.</p>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/alerte-desactivee">) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <Suspense>
        <Message searchParams={searchParams as Promise<{ erreur?: string }>} />
      </Suspense>
      <Link href="/tableau-de-bord" className="mt-6 inline-block font-medium text-orange-600 hover:underline">
        Voir mes alertes
      </Link>
    </div>
  );
}
