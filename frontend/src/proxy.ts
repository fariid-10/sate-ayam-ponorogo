import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/inventory",
  "/stock-logs",
  "/products",
  "/sales",
  "/expenses",
  "/profile",
  "/cms",
  "/settings",
  "/terminal",
  "/orders",
  "/shift",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("sate_auth_token")?.value;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !token) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/inventory/:path*",
    "/stock-logs/:path*",
    "/products/:path*",
    "/sales/:path*",
    "/expenses/:path*",
    "/profile/:path*",
    "/cms/:path*",
    "/settings/:path*",
    "/terminal/:path*",
    "/orders/:path*",
    "/shift/:path*",
  ],
};
