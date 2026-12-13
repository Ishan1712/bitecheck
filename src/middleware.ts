import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, sessionToken, safeEqual, passcode, authRequired } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  if (!authRequired()) return NextResponse.next();          // local dev with no passcode set

  const pc = passcode();
  const isApi = req.nextUrl.pathname.startsWith("/api/");
  if (!pc) {
    const msg = "BITECHECK_PASSCODE is not set. Add it in Vercel → Settings → Environment Variables, then redeploy.";
    return isApi ? NextResponse.json({ error: msg }, { status: 503 }) : new NextResponse(msg, { status: 503 });
  }

  const got = req.cookies.get(COOKIE)?.value ?? "";
  if (got && safeEqual(got, await sessionToken(pc))) return NextResponse.next();

  // 401 for API calls, so the offline queue keeps the entry instead of dropping it.
  if (isApi) return NextResponse.json({ error: "Signed out — sign in again." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the sign-in page itself and the files a browser fetches
  // before it can sign in: build assets, icons, manifest, service worker.
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico|icon-|manifest.webmanifest|sw.js|exercises/).*)"],
};
