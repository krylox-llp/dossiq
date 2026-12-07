import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  SANDBOX_COOKIE,
  SESSION_COOKIE_OPTIONS,
  hasAccess,
  issueSandboxToken,
  newSandboxId,
  readSandboxId,
} from "@/infrastructure/session/demoSession";

const PASSCODE_PATH = "/passcode";

/**
 * 1. Everything except the passcode page requires the shared passcode.
 * 2. A visitor without a sandbox gets a new sandbox id; the cookie is set on
 *    both the response and the forwarded request so this render already sees it.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === PASSCODE_PATH) return NextResponse.next();

  if (!(await hasAccess(request.cookies.get(ACCESS_COOKIE)?.value))) {
    const url = request.nextUrl.clone();
    url.pathname = PASSCODE_PATH;
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (await readSandboxId(request.cookies.get(SANDBOX_COOKIE)?.value)) return NextResponse.next();

  const token = await issueSandboxToken(newSandboxId());
  request.cookies.set(SANDBOX_COOKIE, token);
  const response = NextResponse.next({ request });
  response.cookies.set(SANDBOX_COOKIE, token, SESSION_COOKIE_OPTIONS);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico)$).*)"],
};
