import crypto from "crypto";

const ENC_PREFIX = "enc:v1:";

function getEncryptionKey(): Buffer {
  const raw = (process.env.ENCRYPTION_KEY || "").trim();
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[Security Warning] ENCRYPTION_KEY belum diatur di production. Menggunakan fallback sementara dari JWT_SECRET."
      );
    }
    const fallback = (process.env.JWT_SECRET || "dev-local-encryption-key").trim();
    return crypto.createHash("sha256").update(fallback).digest();
  }
  return crypto.createHash("sha256").update(raw).digest();
}

/**
 * Encrypts sensitive values using AES-256-GCM.
 * Stored format: enc:v1:<ivHex>:<authTagHex>:<cipherHex>
 */
export function encryptSecret(plain: string): string {
  const trimmed = plain.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith(ENC_PREFIX)) return trimmed;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(trimmed, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts AES-256-GCM values produced by encryptSecret.
 * Backward compatible with legacy plaintext values (without enc:v1: prefix).
 */
export function decryptSecret(stored: string | null | undefined): string {
  if (!stored) return "";
  const trimmed = stored.trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith(ENC_PREFIX)) {
    return trimmed;
  }

  try {
    const body = trimmed.slice(ENC_PREFIX.length);
    const parts = body.split(":");
    if (parts.length !== 3) return "";
    const [ivHex, authTagHex, cipherHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const encrypted = Buffer.from(cipherHex, "hex");

    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    console.error("[Security Error] Gagal mendekripsi kredensial tersimpan. Periksa ENCRYPTION_KEY.");
    return "";
  }
}
