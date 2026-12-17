import { NextResponse, type NextRequest } from "next/server";
import { routeAccess } from "@/infrastructure/auth/routeAccess";
import { createSupabaseAuthClient, signedInUser } from "@/infrastructure/auth/supabaseAuthClient";

const LOGIN_PATH = "/login";

/**
 * 1. Refreshes the Supabase Auth session on every request, writing renewed
 *    cookies to both the forwarded request (so this render sees them) and the
 *    response (so the browser keeps them).
 * 2. Routes that exist and read dossier data require a signed-in user; every
 *    other path is left to Next.js, so a URL no route matches renders the
 *    not-found page instead of bouncing to /login.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createSupabaseAuthClient({
    getAll: () => request.cookies.getAll(),
    setAll: (cookiesToSet) => {
      for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
    },
  });

  const user = await signedInUser(supabase);
  const { pathname, search } = request.nextUrl;
  if (user || routeAccess(pathname) !== "session") return response;

  const url = request.nextUrl.clone();
  url.pathname = LOGIN_PATH;
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  const redirect = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Static files (public images such as the landing page screenshots) never need a session.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpe?g|webp|avif|gif|svg|ico)$).*)"],
};
