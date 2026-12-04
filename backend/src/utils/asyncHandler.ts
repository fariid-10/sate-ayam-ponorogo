import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wraps Express 4 async route handlers so rejected promises always reach
 * the centralized JSON error middleware instead of hanging requests.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
