import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/sign-in", "/welcome", "/auth/"];

/**
 * Refreshes the Supabase session cookie on each navigation and keeps the app
 * behind sign-in (or the demo) once Supabase is configured. A signed-out
 * visitor at "/" gets the landing page instead of a login form. This is an
 * optimistic check only: row level security is what actually protects data.
 */
export async function proxy(request: NextRequest) {
  if (!supabaseConfigured) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Verifies the JWT (locally when the project uses asymmetric signing keys).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`));
  const inDemo = request.cookies.get(DEMO_COOKIE)?.value === "1";

  // Both answers depend on who is asking, so neither may be cached.
  const answer = (res: NextResponse) => {
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };
  const redirectTo = (path: string) => answer(NextResponse.redirect(new URL(path, request.url)));

  if (!signedIn && !inDemo && !isPublic) {
    if (pathname === "/") return answer(NextResponse.rewrite(new URL("/welcome", request.url), { request }));
    return redirectTo(`/sign-in?next=${encodeURIComponent(pathname + search)}`);
  }
  if (signedIn && pathname === "/sign-in") return redirectTo("/");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)"],
};
