"use server";

import { DASHBOARD_PATH } from "@/app/routes";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeRedirectPath } from "@/infrastructure/auth/safeRedirectPath";
import { serverAuthClient } from "@/infrastructure/auth/serverAuth";

/** Starts the Google OAuth flow; Google sends the user back to /auth/callback. */
export async function signInWithGoogle(form: FormData): Promise<void> {
  const origin = (await headers()).get("origin");
  if (!origin) redirect("/login?error=oauth");

  const next = safeRedirectPath(String(form.get("next") ?? ""), DASHBOARD_PATH);
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", next);

  const { data, error } = await (await serverAuthClient()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) redirect(`/login?error=oauth&next=${encodeURIComponent(next)}`);
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  await (await serverAuthClient()).auth.signOut();
  redirect("/login");
}
