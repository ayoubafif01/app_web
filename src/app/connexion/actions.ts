"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { env, isSupabaseConfigured } from "@/lib/env";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

const emailSchema = z.email();

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { status: "error", message: "Cette adresse e-mail n'est pas valide." };
  if (!isSupabaseConfigured()) {
    return { status: "error", message: "La connexion n'est pas encore configurée (Supabase)." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: `${env.siteUrl}/auth/callback`, shouldCreateUser: true },
  });
  if (error) {
    console.error("[connexion]", error.message);
    return { status: "error", message: "Impossible d'envoyer l'e-mail pour l'instant. Réessaie dans quelques minutes." };
  }
  return { status: "sent", message: parsed.data };
}
