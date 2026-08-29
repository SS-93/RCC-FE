import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

/**
 * Server-side Supabase client.
 *
 * Uses the service_role key, which bypasses RLS. Every table in
 * supabase/migrations/0001 has RLS enabled with no policies, so this client is
 * the only way in — and `server-only` makes importing it from a client
 * component a build error rather than a leaked admin key.
 */

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!supabaseConfig.configured) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }
  client ??= createClient(supabaseConfig.url!, supabaseConfig.serviceRoleKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
