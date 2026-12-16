// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeInternalRedirect, getSafeRedirect } from '../../security/redirectValidation.ts';
import { isSafeExternalUrl } from '../../security/ssrfProtection.ts';
import fs from 'node:fs';
import path from 'node:path';

test('SEC-REDIRECT-1: Standard safe relative paths are permitted', () => {
  assert.equal(isSafeInternalRedirect('/dashboard'), true);
  assert.equal(isSafeInternalRedirect('/admin'), true);
  assert.equal(isSafeInternalRedirect('/admin/pyqs?filter=ssc&tier=1'), true);
  assert.equal(isSafeInternalRedirect('/onboarding?step=2'), true);
  assert.equal(isSafeInternalRedirect('/exams/bpsc/pyqs'), true);
});

test('SEC-REDIRECT-2: Backslash-based open redirect vectors are strictly rejected', () => {
  // Browsers normalize /\ or /\\ to // (protocol-relative external redirect)
  assert.equal(isSafeInternalRedirect('/\\evil.com'), false);
  assert.equal(isSafeInternalRedirect('/\\\\evil.com'), false);
  assert.equal(isSafeInternalRedirect('/\\/evil.com'), false);
  assert.equal(isSafeInternalRedirect('/path\\to\\nowhere'), false);
  assert.equal(isSafeInternalRedirect('/%5cevil.com'), false);
  assert.equal(isSafeInternalRedirect('/%5Cevil.com'), false);
  assert.equal(isSafeInternalRedirect('/%2f%2fevil.com'), false);
});

test('SEC-REDIRECT-3: Protocol-relative and external URLs are rejected', () => {
  assert.equal(isSafeInternalRedirect('//evil.com'), false);
  assert.equal(isSafeInternalRedirect('///evil.com'), false);
  assert.equal(isSafeInternalRedirect('https://evil.com'), false);
  assert.equal(isSafeInternalRedirect('http://evil.com'), false);
  assert.equal(isSafeInternalRedirect('ftp://evil.com'), false);
});

test('SEC-REDIRECT-4: Dangerous pseudo-schemes are rejected', () => {
  assert.equal(isSafeInternalRedirect('javascript:alert(1)'), false);
  assert.equal(isSafeInternalRedirect('/javascript:alert(1)'), false);
  assert.equal(isSafeInternalRedirect('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeInternalRedirect('/data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeInternalRedirect('vbscript:msgbox(1)'), false);
});

test('SEC-REDIRECT-5: Control characters, CRLF, and null bytes are rejected', () => {
  assert.equal(isSafeInternalRedirect('/test\r\nSet-Cookie:evil=1'), false);
  assert.equal(isSafeInternalRedirect('/test\0admin'), false);
  assert.equal(isSafeInternalRedirect('/test\x1fadmin'), false);
});

test('SEC-REDIRECT-6: getSafeRedirect falls back appropriately', () => {
  assert.equal(getSafeRedirect('/\\evil.com', '/dashboard'), '/dashboard');
  assert.equal(getSafeRedirect('https://attacker.com', '/dashboard'), '/dashboard');
  assert.equal(getSafeRedirect('', '/fallback'), '/fallback');
  assert.equal(getSafeRedirect(null, '/fallback'), '/fallback');
  assert.equal(getSafeRedirect('/admin/pyqs', '/dashboard'), '/admin/pyqs');
});

test('SEC-SSRF-7: isSafeExternalUrl blocks IPv4 private, loopback, and metadata ranges', () => {
  assert.equal(isSafeExternalUrl('https://localhost/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://127.0.0.1/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://169.254.169.254/latest/meta-data').safe, false);
  assert.equal(isSafeExternalUrl('https://10.0.0.1/img.jpg').safe, false);
  assert.equal(isSafeExternalUrl('https://192.168.1.1/img.jpg').safe, false);
  assert.equal(isSafeExternalUrl('https://172.16.0.1/img.jpg').safe, false);
  assert.equal(isSafeExternalUrl('https://sub.local/img.png').safe, false);
  assert.equal(isSafeExternalUrl('https://sub.internal/img.png').safe, false);
});

test('SEC-SSRF-8: isSafeExternalUrl blocks IPv6 loopback, unspecified, and private ranges', () => {
  assert.equal(isSafeExternalUrl('https://[::1]/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://[0:0:0:0:0:0:0:1]/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://[::]/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://[fe80::1]/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://[fc00::1]/image.png').safe, false);
  assert.equal(isSafeExternalUrl('https://[fd12:3456:789a::1]/image.png').safe, false);
});

test('SEC-SSRF-9: isSafeExternalUrl permits valid public HTTPS image sources', () => {
  assert.equal(isSafeExternalUrl('https://images.unsplash.com/photo-123.jpg').safe, true);
  assert.equal(isSafeExternalUrl('https://www.taiyaribook.in/assets/banner.png').safe, true);
});

test('SEC-RBAC-10: PRIMARY_SUPER_ADMIN_EMAIL resolves cleanly, supports environment override, and stays server-only', () => {
  const serverContent = fs.readFileSync(path.resolve(process.cwd(), 'lib/admin/primarySuperAdmin.ts'), 'utf8');
  assert.ok(serverContent.includes('process.env.PRIMARY_SUPER_ADMIN_EMAIL'));
  assert.ok(serverContent.includes('process.env.ADMIN_EMAIL'));
  assert.ok(serverContent.includes('kaishmd2002@gmail.com'));
  // rbac.ts is bundled into the browser: it must not carry the email.
  const rbacContent = fs.readFileSync(path.resolve(process.cwd(), 'lib/admin/rbac.ts'), 'utf8');
  assert.ok(!rbacContent.includes('kaishmd2002@gmail.com'));
});
