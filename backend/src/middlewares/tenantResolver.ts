import type { Request, Response, NextFunction } from "express";

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: "admin" | "kasir";
  storeId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      storeId: string;
    }
  }
}

export function tenantResolver(req: Request, _res: Response, next: NextFunction): void {
  const headerTenant = req.headers["x-store-id"];
  const queryTenant = typeof req.query.store_id === "string" ? req.query.store_id : undefined;

  req.storeId =
    (typeof headerTenant === "string" && headerTenant.trim() !== "" ? headerTenant.trim() : undefined) ||
    queryTenant ||
    req.user?.storeId ||
    "sate-mas-yudi";

  next();
}
