import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAuthClient, signedInUser, type SignedInUser } from "./supabaseAuthClient";

/**
 * Supabase Auth client for server components, server actions and route
 * handlers. Server components cannot write cookies; middleware refreshes the
 * session before they render, so a failed write there is safe to ignore.
 */
export async function serverAuthClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  return createSupabaseAuthClient({
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      try {
        for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
      } catch {
        // Called from a server component; middleware has already refreshed the session.
      }
    },
  });
}

/** The verified signed-in user for this request, or null. Deduplicated per request. */
export const currentUser = cache(async (): Promise<SignedInUser | null> => signedInUser(await serverAuthClient()));
