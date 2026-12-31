import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database";
import type { AuthenticatedUser } from "./tenantResolver";

const JWT_SECRET = process.env.JWT_SECRET || "sate-mas-yudi-jwt-secret-key-local";

export function getAuthCookieOptions(remember = false) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
    path: "/",
  };
}

export function signAuthToken(
  user: AuthenticatedUser & { tokenVersion?: number },
  remember = false
): string {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      storeId: user.storeId,
      tv: user.tokenVersion ?? 1,
    },
    JWT_SECRET,
    { expiresIn: remember ? "30d" : "1d" }
  );
}

export function extractRequestToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
  const cookieToken = req.cookies?.sate_auth_token as string | undefined;
  return cookieToken || bearerToken;
}

export function verifyRawToken(token: string): (AuthenticatedUser & { tv?: number }) | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthenticatedUser & { tv?: number };
  } catch {
    return null;
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractRequestToken(req);

    if (!token) {
      res.status(401).json({ message: "Unauthenticated. Silakan login terlebih dahulu." });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser & { tv?: number };
    const dbUser = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!dbUser || !dbUser.isActive) {
      res.clearCookie("sate_auth_token", { path: "/" });
      res.status(401).json({
        message: "Akun tidak aktif atau tidak ditemukan. Hubungi administrator.",
      });
      return;
    }

    // Revocation check: tokenVersion mismatch invalidates old tokens immediately
    if (typeof decoded.tv !== "number" || decoded.tv !== dbUser.tokenVersion) {
      res.clearCookie("sate_auth_token", { path: "/" });
      res.status(401).json({
        message: "Sesi telah dicabut atau berakhir. Silakan login kembali.",
      });
      return;
    }

    req.user = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      kodeAkun: dbUser.kodeAkun,
      storeId: dbUser.storeId,
    };
    req.storeId = dbUser.storeId;

    next();
  } catch {
    res.clearCookie("sate_auth_token", { path: "/" });
    res.status(401).json({ message: "Sesi telah berakhir atau token tidak valid." });
  }
}
