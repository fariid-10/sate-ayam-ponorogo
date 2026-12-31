import type { Request, Response, NextFunction } from "express";

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: "admin" | "kasir";
  kodeAkun?: string | null;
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

const VALID_STORE_ID = /^[a-z0-9-]{1,64}$/i;

export function tenantResolver(req: Request, _res: Response, next: NextFunction): void {
  const defaultStoreId = process.env.DEFAULT_STORE_ID || "sate-mas-yudi";
  const headerTenant = req.headers["x-store-id"];
  const queryTenant = typeof req.query.store_id === "string" ? req.query.store_id.trim() : undefined;

  const candidate =
    (typeof headerTenant === "string" && headerTenant.trim() !== "" ? headerTenant.trim() : undefined) ||
    queryTenant ||
    req.user?.storeId ||
    defaultStoreId;

  req.storeId = VALID_STORE_ID.test(candidate) ? candidate : defaultStoreId;
  next();
}
