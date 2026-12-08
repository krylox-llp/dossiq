import { DASHBOARD_PATH } from "@/app/routes";
import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/infrastructure/auth/safeRedirectPath";
import { serverAuthClient } from "@/infrastructure/auth/serverAuth";
import { container } from "@/infrastructure/container";

/** Google → Supabase → here: exchanges the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeRedirectPath(searchParams.get("next"), DASHBOARD_PATH);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await serverAuthClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Invite-only: a Google account that isn't on the members list is signed straight back out.
      if (!(await container().access.isMember(data.user?.email))) {
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/login?error=not_invited", origin));
      }
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  const login = new URL("/login", origin);
  login.searchParams.set("error", "oauth");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
