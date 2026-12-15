import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

/** Page d'arrivée du lien de connexion reçu par e-mail. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/tableau-de-bord", env.siteUrl));
    console.error("[connexion] lien refusé :", error.message);
  }
  return NextResponse.redirect(new URL("/connexion?erreur=lien", env.siteUrl));
}
