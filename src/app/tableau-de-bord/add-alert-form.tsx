"use client";

import { useActionState, useEffect, useRef } from "react";
import { addAlert, type AddAlertState } from "./actions";

export function AddAlertForm({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState<AddAlertState, FormData>(addAlert, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_auto]">
        <label className="block">
          <span className="sr-only">Lien du produit Amazon</span>
          <input
            name="url"
            type="text"
            inputMode="url"
            required
            disabled={disabled}
            placeholder="Colle le lien Amazon.fr du produit"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 disabled:bg-slate-100"
          />
        </label>
        <label className="relative block">
          <span className="sr-only">Prix cible en euros</span>
          <input
            name="prix"
            type="text"
            inputMode="decimal"
            required
            disabled={disabled}
            placeholder="Prix cible"
            className="w-full rounded-lg border border-slate-300 py-2.5 pr-8 pl-3 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 disabled:bg-slate-100"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400">€</span>
        </label>
        <button
          type="submit"
          disabled={pending || disabled}
          className="rounded-lg bg-orange-500 px-5 py-2.5 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {pending ? "Ajout…" : "Créer l'alerte"}
        </button>
      </div>
      {state.status !== "idle" && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={state.status === "error" ? "text-sm text-red-600" : "text-sm text-green-700"}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
