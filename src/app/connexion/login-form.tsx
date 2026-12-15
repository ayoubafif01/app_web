"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div className="rounded-xl bg-green-50 p-4 text-green-800" role="status">
        <p className="font-semibold">C&apos;est envoyé !</p>
        <p className="mt-1">
          Ouvre l&apos;e-mail reçu sur <strong>{state.message}</strong> et clique sur le lien pour te connecter. Pense à
          regarder dans les spams.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Ton adresse e-mail</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="toi@exemple.fr"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
        />
      </label>
      {state.status === "error" && (
        <p className="text-sm text-red-600" role="alert">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-orange-500 px-4 py-2.5 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
      >
        {pending ? "Envoi…" : "Recevoir mon lien de connexion"}
      </button>
      <p className="text-center text-xs text-slate-500">Pas de mot de passe : on t&apos;envoie un lien par e-mail.</p>
    </form>
  );
}
