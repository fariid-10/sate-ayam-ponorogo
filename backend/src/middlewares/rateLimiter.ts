import type { Request, Response, NextFunction } from "express";

interface BucketEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, BucketEntry>();
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS).unref();

export function getClientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || "unknown").toString();
}

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  message?: string;
  keyGenerator?: (req: Request) => string;
}

export function createRateLimiter(options: RateLimiterOptions) {
  const {
    windowMs,
    max,
    keyPrefix,
    message = "Terlalu banyak permintaan. Silakan coba beberapa saat lagi.",
    keyGenerator,
  } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const rawKey = keyGenerator ? keyGenerator(req) : getClientIp(req);
    const key = `${keyPrefix}:${rawKey}`;

    const entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (entry.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        message,
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    entry.count += 1;
    next();
  };
}

// Brute-force login protection: max 5 failed attempts per 15 min per IP+email,
// and max 20 failed attempts per 15 min per IP across all emails.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS_PER_ACCOUNT = 5;
const MAX_FAILS_PER_IP = 20;

const loginFailures = new Map<string, BucketEntry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of loginFailures.entries()) {
    if (entry.resetAt <= now) {
      loginFailures.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS).unref();

function bumpFailure(key: string): void {
  const now = Date.now();
  const entry = loginFailures.get(key);
  if (!entry || entry.resetAt <= now) {
    loginFailures.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function checkLoginLockout(
  ip: string,
  email: string
): { locked: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const normalizedEmail = email.trim().toLowerCase();
  const accEntry = loginFailures.get(`acc:${ip}:${normalizedEmail}`);
  const ipEntry = loginFailures.get(`ip:${ip}`);

  if (accEntry && accEntry.resetAt > now && accEntry.count >= MAX_FAILS_PER_ACCOUNT) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((accEntry.resetAt - now) / 1000)),
    };
  }
  if (ipEntry && ipEntry.resetAt > now && ipEntry.count >= MAX_FAILS_PER_IP) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((ipEntry.resetAt - now) / 1000)),
    };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

export function recordLoginFailure(ip: string, email: string): void {
  const normalizedEmail = email.trim().toLowerCase();
  bumpFailure(`acc:${ip}:${normalizedEmail}`);
  bumpFailure(`ip:${ip}`);
}

export function recordLoginSuccess(ip: string, email: string): void {
  const normalizedEmail = email.trim().toLowerCase();
  loginFailures.delete(`acc:${ip}:${normalizedEmail}`);
}
