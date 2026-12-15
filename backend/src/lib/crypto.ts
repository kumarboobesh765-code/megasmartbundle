import crypto from 'node:crypto';

/**
 * Generates a cryptographically strong random access token (64 hex chars = 256 bits)
 * and its SHA-256 hex digest for storage in the database.
 */
export function generateAccessToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Hashes a raw token or OTP with SHA-256 so raw secrets are never persisted at rest.
 */
export function hashToken(rawValue: string): string {
  return crypto.createHash('sha256').update(rawValue).digest('hex');
}

/**
 * Timing-safe string comparison to prevent timing side-channel leaks.
 */
export function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Generates a 6-digit numeric OTP using cryptographically secure randomness.
 */
export function generateNumericOtp(): string {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}

/**
 * Generates a human-friendly unique order number, e.g. ORD-20261215-A1B2C3.
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${y}${m}${d}-${suffix}`;
}
