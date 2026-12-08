import { DASHBOARD_PATH } from "@/app/routes";
import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/infrastructure/auth/safeRedirectPath";
import { serverAuthClient } from "@/infrastructure/auth/serverAuth";

/** Google → Supabase → here: exchanges the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeRedirectPath(searchParams.get("next"), DASHBOARD_PATH);
  const code = searchParams.get("code");

  if (code) {
    const { error } = await (await serverAuthClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  const login = new URL("/login", origin);
  login.searchParams.set("error", "oauth");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
