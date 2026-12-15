import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Client Supabase avec la clé secrète : contourne les règles RLS.
 * À n'utiliser que côté serveur, après avoir vérifié qui fait la demande.
 */
export function createAdminClient() {
  if (!env.supabaseUrl || !env.supabaseSecretKey) {
    throw new Error("Supabase n'est pas configuré (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY).");
  }
  return createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
