import type { Request, Response, NextFunction } from "express";

export function roleMiddleware(allowedRoles: Array<"admin" | "kasir">) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Unauthenticated." });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: "Akses ditolak: Role akun Anda tidak memiliki izin untuk fitur ini.",
      });
      return;
    }

    next();
  };
}
