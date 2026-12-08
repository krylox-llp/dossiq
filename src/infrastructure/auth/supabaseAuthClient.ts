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
  /** Display name from the identity provider (Google), if it sent one. */
  readonly name: string | null;
}

function displayName(metadata: Record<string, unknown> | undefined): string | null {
  const value = metadata?.full_name ?? metadata?.name;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** The verified signed-in user, or null. Refreshes an expired session as a side effect. */
export async function signedInUser(supabase: SupabaseClient): Promise<SignedInUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) return null;
  const { sub, email, user_metadata } = data.claims;
  return { id: sub, email: email ?? null, name: displayName(user_metadata) };
}
