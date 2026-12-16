import crypto from 'crypto';

/**
 * Application-level TOTP (RFC 6238) for administrator two-factor authentication.
 *
 * Used for Clerk-authenticated administrators so that 2FA does not depend on the
 * Clerk plan. Secrets are stored encrypted (AES-256-GCM) in public.admin_mfa_factors,
 * which is only reachable with the service-role key.
 *
 * Server-only module (uses node:crypto).
 */

export const TOTP_ISSUER = 'TaiyariBook';
export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
/** Accept the previous / next 30s step to tolerate small clock drift. */
export const TOTP_WINDOW = 1;

export const MFA_MAX_FAILED_ATTEMPTS = 5;
export const MFA_LOCKOUT_MINUTES = 15;
export const RECOVERY_CODE_COUNT = 8;

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/g, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error('Invalid base32 character');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** 160-bit secret, the RFC 4226 recommended size. */
export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function generateHotp(secretBase32: string, counter: number): string {
  const key = base32Decode(secretBase32);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

export function currentTotpStep(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
}

export function generateTotp(secretBase32: string, nowMs: number = Date.now()): string {
  return generateHotp(secretBase32, currentTotpStep(nowMs));
}

/**
 * Verifies a TOTP code. Returns the matched time step, or null.
 * Steps <= lastUsedStep are rejected so a code cannot be replayed.
 */
export function verifyTotp(
  secretBase32: string,
  code: string,
  options: { lastUsedStep?: number | null; nowMs?: number } = {}
): number | null {
  const cleaned = (code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) return null;

  const step = currentTotpStep(options.nowMs ?? Date.now());
  const expected = Buffer.from(cleaned);
  let matched: number | null = null;

  for (let w = -TOTP_WINDOW; w <= TOTP_WINDOW; w++) {
    const candidateStep = step + w;
    const candidate = Buffer.from(generateHotp(secretBase32, candidateStep));
    // Evaluate every window step to keep timing independent of which step matched
    if (crypto.timingSafeEqual(candidate, expected) && matched === null) {
      matched = candidateStep;
    }
  }

  if (matched === null) return null;
  if (options.lastUsedStep != null && matched <= options.lastUsedStep) return null;
  return matched;
}

export function buildOtpAuthUri(secretBase32: string, accountLabel: string): string {
  const label = encodeURIComponent(`${TOTP_ISSUER}:${accountLabel}`);
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer: TOTP_ISSUER,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Secret encryption (AES-256-GCM) keyed from ADMIN_MFA_SECRET
// ---------------------------------------------------------------------------

export function isAdminMfaSecretConfigured(): boolean {
  const s = process.env.ADMIN_MFA_SECRET;
  return Boolean(s && s.length >= 32);
}

function getEncryptionKey(): Buffer {
  const secret = process.env.ADMIN_MFA_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_MFA_SECRET is not configured (min 32 characters).');
  }
  return crypto.createHash('sha256').update(`totp-encryption:${secret}`).digest();
}

export function encryptTotpSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

export function decryptTotpSecret(payload: string): string {
  const [version, ivB64, tagB64, dataB64] = (payload || '').split(':');
  if (version !== 'v1' || !ivB64 || !tagB64 || !dataB64) {
    throw new Error('Unsupported TOTP secret format');
  }
  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
}

// ---------------------------------------------------------------------------
// Recovery codes
// ---------------------------------------------------------------------------

const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

export function normalizeRecoveryCode(code: string): string {
  return (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function looksLikeRecoveryCode(code: string): boolean {
  return normalizeRecoveryCode(code).length === 10;
}

export function hashRecoveryCode(code: string): string {
  return crypto.createHash('sha256').update(`recovery:${normalizeRecoveryCode(code)}`).digest('hex');
}

/** Returns display codes (XXXXX-XXXXX) and their hashes for storage. */
export function generateRecoveryCodes(count: number = RECOVERY_CODE_COUNT): { codes: string[]; hashes: string[] } {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(10);
    let raw = '';
    for (const b of bytes) raw += RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length];
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5)}`);
  }
  return { codes, hashes: codes.map(hashRecoveryCode) };
}

/** Returns the index of the matching hash, or -1. */
export function findRecoveryCode(code: string, hashes: string[]): number {
  const candidate = Buffer.from(hashRecoveryCode(code), 'hex');
  let found = -1;
  hashes.forEach((h, i) => {
    const stored = Buffer.from(h, 'hex');
    if (stored.length === candidate.length && crypto.timingSafeEqual(stored, candidate) && found === -1) {
      found = i;
    }
  });
  return found;
}
