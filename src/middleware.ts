import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PUBLIC = ["/", "/login", "/register", "/robots.txt", "/sitemap.xml", "/r"];
/** Public prefixes: QR reflection pages are opened by visitors without an account. */
const PUBLIC_PREFIXES = ["/r/"];
const clean = (v?: string) => (v ?? "").trim().replace(/^["']|["']$/g, "");
function normalizeUrl(v?: string) {
  let u = clean(v).replace(/\/+$/, "");
  if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
  try { return u ? new URL(u).origin : ""; } catch { return ""; }
}

/**
 * Refreshes the Supabase session cookie (when configured) and redirects signed-out
 * visitors away from private pages. Real authorization happens server-side in every
 * page, server action and API route (lib/auth/guards.ts).
 */
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const url = normalizeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anon = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  let signedIn = false;

  if (url && anon && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const supabase = createServerClient(url, anon, {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (list) => {
            list.forEach(({ name, value }) => req.cookies.set(name, value));
            res = NextResponse.next({ request: req });
            list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
          },
        },
      });
      // getSession() reads the cookie locally and only calls Supabase when the token has to be
      // refreshed; getUser() would add a network round-trip to every page view and prefetch.
      // This check only decides the redirect — pages verify the user with getUser() themselves.
      const { data } = await supabase.auth.getSession();
      signedIn = !!data.session;
    } catch (err) {
      console.error("[middleware] Supabase session check failed:", err);
      signedIn = false;
    }
  } else {
    signedIn = !!req.cookies.get("tl_session")?.value;
  }

  const path = req.nextUrl.pathname;
  const isPublic = PUBLIC.includes(path) || PUBLIC_PREFIXES.some((p) => path.startsWith(p));
  if (!signedIn && !isPublic && !path.startsWith("/api/")) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico|mediapipe/|digital-simulator|kokshetau|.*\\.(?:png|jpg|svg|webp|wasm)$).*)"],
};
