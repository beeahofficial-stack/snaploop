import { NextResponse } from "next/server";
import { DEFAULT_GUEST_PROFILE, SNAPLOOP_DEMO_COOKIE, SNAPLOOP_USER_COOKIE } from "@/lib/auth/session";

export async function POST() {
  const isProd = process.env.NODE_ENV === "production";
  const cookieOpts = {
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd,
    maxAge: 60 * 60 * 24 * 7,
  };

  const response = NextResponse.json({ ok: true, profile: DEFAULT_GUEST_PROFILE });
  response.cookies.set(SNAPLOOP_DEMO_COOKIE, "true", cookieOpts);
  response.cookies.set(SNAPLOOP_USER_COOKIE, JSON.stringify(DEFAULT_GUEST_PROFILE), cookieOpts);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SNAPLOOP_DEMO_COOKIE);
  response.cookies.delete(SNAPLOOP_USER_COOKIE);
  return response;
}
