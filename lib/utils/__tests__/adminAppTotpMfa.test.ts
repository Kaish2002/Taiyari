// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

process.env.ADMIN_MFA_SECRET = 'test-secret-that-is-at-least-32-characters-long';

const totp = await import('../../admin/totp.ts');
const mfaSession = await import('../../admin/mfaSession.ts');

const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // base32("12345678901234567890")

test('TOTP matches RFC 6238 SHA-1 test vectors (6-digit truncation)', () => {
  assert.equal(totp.generateTotp(RFC_SECRET, 59 * 1000), '287082');
  assert.equal(totp.generateTotp(RFC_SECRET, 1111111109 * 1000), '081804');
  assert.equal(totp.generateTotp(RFC_SECRET, 1234567890 * 1000), '005924');
  assert.equal(totp.generateTotp(RFC_SECRET, 2000000000 * 1000), '279037');
});

test('base32 round-trips', () => {
  const buf = Buffer.from('12345678901234567890');
  assert.equal(totp.base32Encode(buf), RFC_SECRET);
  assert.deepEqual(totp.base32Decode(RFC_SECRET), buf);
});

test('verifyTotp accepts ±1 step drift and rejects replay / bad input', () => {
  const now = 1111111109 * 1000;
  const step = totp.currentTotpStep(now);
  const prev = totp.generateHotp(RFC_SECRET, step - 1);
  const next = totp.generateHotp(RFC_SECRET, step + 1);
  const far = totp.generateHotp(RFC_SECRET, step + 3);

  assert.equal(totp.verifyTotp(RFC_SECRET, '081804', { nowMs: now }), step);
  assert.equal(totp.verifyTotp(RFC_SECRET, prev, { nowMs: now }), step - 1);
  assert.equal(totp.verifyTotp(RFC_SECRET, next, { nowMs: now }), step + 1);
  assert.equal(totp.verifyTotp(RFC_SECRET, far, { nowMs: now }), null);
  // Replay: same or older step than the last accepted one is rejected
  assert.equal(totp.verifyTotp(RFC_SECRET, '081804', { nowMs: now, lastUsedStep: step }), null);
  assert.equal(totp.verifyTotp(RFC_SECRET, '12345', { nowMs: now }), null);
  assert.equal(totp.verifyTotp(RFC_SECRET, 'abcdef', { nowMs: now }), null);
});

test('TOTP secret encryption round-trips and detects tampering', () => {
  const secret = totp.generateTotpSecret();
  const enc = totp.encryptTotpSecret(secret);
  assert.ok(enc.startsWith('v1:'));
  assert.ok(!enc.includes(secret));
  assert.equal(totp.decryptTotpSecret(enc), secret);
  const parts = enc.split(':');
  const flipped = Buffer.from(parts[3], 'base64');
  flipped[0] ^= 1;
  parts[3] = flipped.toString('base64');
  assert.throws(() => totp.decryptTotpSecret(parts.join(':')));
});

test('recovery codes: format, single match, normalisation', () => {
  const { codes, hashes } = totp.generateRecoveryCodes();
  assert.equal(codes.length, 8);
  for (const c of codes) assert.match(c, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  assert.equal(totp.findRecoveryCode(codes[3], hashes), 3);
  assert.equal(totp.findRecoveryCode(codes[3].toLowerCase().replace('-', ' '), hashes), 3);
  assert.equal(totp.findRecoveryCode('AAAAA-AAAAA', hashes), -1);
  assert.ok(totp.looksLikeRecoveryCode(codes[0]));
  assert.ok(!totp.looksLikeRecoveryCode('123456'));
});

test('otpauth URI carries issuer and secret', () => {
  const uri = totp.buildOtpAuthUri(RFC_SECRET, 'admin@example.com');
  assert.ok(uri.startsWith('otpauth://totp/TaiyariBook%3Aadmin%40example.com?'));
  assert.ok(uri.includes(`secret=${RFC_SECRET}`));
  assert.ok(uri.includes('issuer=TaiyariBook'));
});

test('MFA session token is bound to profile + Clerk session and expires', async () => {
  const token = await mfaSession.createAdminMfaSessionToken('profile-1', 'sess_1');
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(token, 'profile-1', 'sess_1'), true);
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(token, 'profile-2', 'sess_1'), false);
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(token, 'profile-1', 'sess_2'), false);
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(null, 'profile-1', 'sess_1'), false);
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(token + 'x', 'profile-1', 'sess_1'), false);

  const expired = await mfaSession.createAdminMfaSessionToken('profile-1', 'sess_1', -10);
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(expired, 'profile-1', 'sess_1'), false);

  // Forged payload with a valid-looking signature from another token is rejected
  const other = await mfaSession.createAdminMfaSessionToken('profile-9', 'sess_9');
  const forged = `${token.split('.')[0]}.${other.split('.')[1]}`;
  assert.equal(await mfaSession.verifyAdminMfaSessionToken(forged, 'profile-1', 'sess_1'), false);
});

test('MFA session verification fails closed without ADMIN_MFA_SECRET', async () => {
  const token = await mfaSession.createAdminMfaSessionToken('profile-1', 'sess_1');
  const saved = process.env.ADMIN_MFA_SECRET;
  delete process.env.ADMIN_MFA_SECRET;
  try {
    assert.equal(await mfaSession.verifyAdminMfaSessionToken(token, 'profile-1', 'sess_1'), false);
  } finally {
    process.env.ADMIN_MFA_SECRET = saved;
  }
});

const root = path.resolve(import.meta.dirname, '../../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('admin API routes enforce origin checks and permissions', () => {
  assert.match(read('app/api/admin/questions/clear-bank/route.ts'), /verifyAdminRequest\(\{ superAdminOnly: true, request: req \}\)/);
  assert.match(read('app/api/admin/diagnostics/route.ts'), /superAdminOnly: true/);
  assert.match(read('app/api/admin/questions/import/route.ts'), /permission: 'manage_questions'/);
  assert.match(read('app/api/admin/live-forms/documents/upload/route.ts'), /permission: 'manage_recruitments'/);
  // Nothing may opt out of 2FA except the 2FA endpoints themselves
  const offenders = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, e.name);
      if (e.isDirectory()) walk(rel);
      else if (e.name === 'route.ts' && !rel.includes(`${path.sep}mfa${path.sep}`)) {
        if (/requireMfa:\s*false|requireAal2:\s*false/.test(read(rel))) offenders.push(rel);
      }
    }
  };
  walk('app/api');
  assert.deepEqual(offenders, []);
});

test('middleware and layout enforce 2FA for Clerk admins', () => {
  const mw = read('middleware.ts');
  assert.ok(mw.includes('verifyAdminMfaSessionToken('));
  assert.ok(mw.includes("'/admin/mfa-verify' : '/admin/mfa-setup'"));
  assert.ok(!mw.includes('not required on Clerk free tier'));
  const layout = read('app/admin/layout.tsx');
  assert.ok(layout.includes("authResult.authSource === 'clerk' && !authResult.isMfaVerified"));
});

test('rollback scripts are not in the migrations folder', () => {
  const files = fs.readdirSync(path.join(root, 'supabase/migrations'));
  assert.deepEqual(files.filter((f) => /rollback/i.test(f)), []);
});
