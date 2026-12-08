import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authEnv } from "../config/authEnv";

/**
 * A Supabase client that keeps the signed-in user's session in cookies. The
 * caller supplies cookie access for its context (middleware, server component,
 * server action, route handler). Edge-safe.
 */
export function createSupabaseAuthClient(cookies: CookieMethodsServer): SupabaseClient {
  const { supabaseUrl, publishableKey } = authEnv();
  return createServerClient(supabaseUrl, publishableKey, { cookies });
}

export interface SignedInUser {
  readonly id: string;
  readonly email: string | null;
}

/** The verified signed-in user, or null. Refreshes an expired session as a side effect. */
export async function signedInUser(supabase: SupabaseClient): Promise<SignedInUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) return null;
  return { id: data.claims.sub, email: data.claims.email ?? null };
}
