import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_PREFIXES = [
  "/dashboard",
  "/reports",
  "/online-orders",
  "/customers",
  "/shifts",
  "/inventory",
  "/opname",
  "/stock-logs",
  "/products",
  "/sales",
  "/expenses",
  "/profile",
  "/cms",
  "/promos",
  "/settings",
  "/audit-logs",
];

const POS_PREFIXES = ["/terminal", "/orders", "/shift", "/history"];

const PROTECTED_PREFIXES = [...ADMIN_PREFIXES, ...POS_PREFIXES];

interface JwtPayloadLite {
  id?: number;
  role?: "admin" | "kasir";
  exp?: number;
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodePayload(payloadB64: string): JwtPayloadLite | null {
  try {
    const bytes = base64UrlToUint8Array(payloadB64);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as JwtPayloadLite;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

async function verifyJwtEdge(token: string): Promise<JwtPayloadLite | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  const payload = decodePayload(payloadB64);
  if (!payload || typeof payload.exp !== "number") return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp <= nowSec) return null;

  // When JWT_SECRET is configured on frontend server env, cryptographically verify HS256 signature
  const secret = process.env.JWT_SECRET;
  if (secret && typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        "raw",
        enc.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"]
      );
      const data = enc.encode(`${headerB64}.${payloadB64}`);
      const sig = base64UrlToUint8Array(signatureB64);
      const sigBuffer = sig.buffer.slice(sig.byteOffset, sig.byteOffset + sig.byteLength) as ArrayBuffer;
      const valid = await crypto.subtle.verify("HMAC", key, sigBuffer, data);
      if (!valid) return null;
    } catch {
      return null;
    }
  }

  return payload;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("sate_auth_token")?.value;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const payload = await verifyJwtEdge(token);
  if (!payload || !payload.role) {
    const res = NextResponse.redirect(new URL("/login", request.url));
    res.cookies.delete("sate_auth_token");
    return res;
  }

  const isAdminRoute = ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isAdminRoute && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/terminal", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/reports/:path*",
    "/online-orders/:path*",
    "/customers/:path*",
    "/shifts/:path*",
    "/inventory/:path*",
    "/opname/:path*",
    "/stock-logs/:path*",
    "/products/:path*",
    "/sales/:path*",
    "/expenses/:path*",
    "/profile/:path*",
    "/cms/:path*",
    "/promos/:path*",
    "/settings/:path*",
    "/audit-logs/:path*",
    "/terminal/:path*",
    "/orders/:path*",
    "/shift/:path*",
    "/history/:path*",
  ],
};
