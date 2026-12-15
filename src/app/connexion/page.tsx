import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

async function LinkError({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  if (!erreur) return null;
  return (
    <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
      Ce lien de connexion a expiré ou a déjà servi. Demande un nouveau lien.
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-2xl font-bold">Connexion</h1>
        <p className="mb-6 text-slate-600">Crée ton compte ou connecte-toi en 10 secondes.</p>
        <Suspense>
          <LinkError searchParams={searchParams as Promise<{ erreur?: string }>} />
        </Suspense>
        <LoginForm />
      </div>
    </div>
  );
}
