import { NextResponse, type NextRequest } from "next/server";
import { verifyAlertToken } from "@/lib/alerts/link-token";
import { createAdminClient } from "@/lib/supabase/admin";

/** Lien « Désactiver cette alerte » envoyé dans les e-mails. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/alertes/[id]/desactiver">) {
  const { id } = await ctx.params;
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const target = new URL("/alerte-desactivee", request.url);

  if (!verifyAlertToken(id, token)) {
    target.searchParams.set("erreur", "1");
    return NextResponse.redirect(target);
  }
  const { error } = await createAdminClient().from("alerts").update({ active: false }).eq("id", id);
  if (error) target.searchParams.set("erreur", "1");
  return NextResponse.redirect(target);
}
