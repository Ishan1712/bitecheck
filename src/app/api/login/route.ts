import { NextResponse } from "next/server";
import { COOKIE, MAX_AGE, sessionToken, safeEqual, passcode } from "@/lib/auth";

/** Only same-site relative paths — never bounce a sign-in to another site. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

export async function POST(req: Request) {
  const form = await req.formData();
  const next = safeNext(form.get("next") as string | null);
  const pc = passcode();
  const given = String(form.get("passcode") ?? "");

  // A small fixed delay makes guessing slow without any state to keep.
  await new Promise(r => setTimeout(r, 400));

  if (!pc || !safeEqual(given, pc)) {
    return NextResponse.redirect(new URL(`/login?error=1&next=${encodeURIComponent(next)}`, req.url), 303);
  }
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  res.cookies.set(COOKIE, await sessionToken(pc), {
    // Secure whenever the request came over HTTPS (always, on Vercel). Testing
    // from a phone over plain http://<mac-ip> on Wi-Fi would otherwise loop on sign-in.
    httpOnly: true, sameSite: "lax", path: "/", maxAge: MAX_AGE,
    secure: (req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "")) === "https",
  });
  return res;
}

/** Sign out this device. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
