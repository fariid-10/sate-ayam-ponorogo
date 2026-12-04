import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database";
import type { AuthenticatedUser } from "./tenantResolver";

const JWT_SECRET = process.env.JWT_SECRET || "sate-mas-yudi-jwt-secret-key-local";

export function signAuthToken(user: AuthenticatedUser, remember = false): string {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      storeId: user.storeId,
    },
    JWT_SECRET,
    { expiresIn: remember ? "30d" : "1d" }
  );
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
    const cookieToken = req.cookies?.sate_auth_token as string | undefined;
    const token = bearerToken || cookieToken;

    if (!token) {
      res.status(401).json({ message: "Unauthenticated. Silakan login terlebih dahulu." });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
    const dbUser = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!dbUser) {
      res.clearCookie("sate_auth_token", { path: "/" });
      res.status(401).json({ message: "Sesi akun tidak ditemukan. Silakan login kembali." });
      return;
    }

    req.user = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      storeId: dbUser.storeId,
    };
    req.storeId = dbUser.storeId;

    next();
  } catch {
    res.clearCookie("sate_auth_token", { path: "/" });
    res.status(401).json({ message: "Sesi telah berakhir atau token tidak valid." });
  }
}
