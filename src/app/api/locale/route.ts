import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { locale } = await request.json() as { locale: string };
  const value = locale === "ur" ? "ur" : "en";
  const res = NextResponse.json({ locale: value });
  res.cookies.set("locale", value, {
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
    sameSite: "lax",
  });
  return res;
}
