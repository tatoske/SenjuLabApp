import crypto from "node:crypto";

interface OtpEntry {
  code: string;
  expiresAt: number;
}

const otpStore = new Map<string, OtpEntry>();
const OTP_TTL_MS = 5 * 60 * 1000;

export function generateTwoFactorCode(userId: string): string {
  const code = crypto.randomInt(100000, 1000000).toString();
  otpStore.set(userId, { code, expiresAt: Date.now() + OTP_TTL_MS });
  return code;
}

export function verifyTwoFactorCode(userId: string, code: string): boolean {
  const entry = otpStore.get(userId);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(userId);
    return false;
  }
  const valid = entry.code === code.trim();
  if (valid) otpStore.delete(userId);
  return valid;
}
