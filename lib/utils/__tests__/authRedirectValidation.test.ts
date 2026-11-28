// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { isSafeInternalRedirect, getSafeRedirect } from '../../security/redirectValidation.ts';

test('REDIRECT-1: rejects null, undefined, and empty redirects and defaults to /dashboard', () => {
  assert.equal(isSafeInternalRedirect(null), false);
  assert.equal(isSafeInternalRedirect(undefined), false);
  assert.equal(isSafeInternalRedirect(''), false);
  assert.equal(isSafeInternalRedirect('   '), false);

  assert.equal(getSafeRedirect(null), '/dashboard');
  assert.equal(getSafeRedirect(undefined), '/dashboard');
  assert.equal(getSafeRedirect(''), '/dashboard');
  assert.equal(getSafeRedirect('   '), '/dashboard');
});

test('REDIRECT-2: accepts valid internal redirects', () => {
  assert.equal(isSafeInternalRedirect('/dashboard'), true);
  assert.equal(isSafeInternalRedirect('/admin'), true);
  assert.equal(isSafeInternalRedirect('/exams/ssc-cgl?tab=pyqs'), true);

  assert.equal(getSafeRedirect('/exams/ssc-cgl?tab=pyqs'), '/exams/ssc-cgl?tab=pyqs');
  assert.equal(getSafeRedirect('  /profile  '), '/profile');
});

test('REDIRECT-3: blocks external, protocol-relative, and malformed redirects', () => {
  const unsafeTargets = [
    'https://evil.com',
    'http://evil.com/login',
    '//evil.com',
    '//evil.com/admin',
    '/\\evil.com',
    '/%2f%2fevil.com',
    '/%5cevil.com',
    '/%E0%A4%A',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '/dashboard\r\nSet-Cookie: pwn=1',
  ];

  for (const target of unsafeTargets) {
    assert.equal(isSafeInternalRedirect(target), false, `Must reject unsafe target: ${target}`);
    assert.equal(getSafeRedirect(target), '/dashboard', `Must fall back to /dashboard for: ${target}`);
  }
});

test('REDIRECT-4: AuthSplitCard narrows nullable redirectParam to string before loginWithGoogle', async () => {
  const authCardPath = path.resolve(process.cwd(), 'components/auth/AuthSplitCard.tsx');
  const content = await fs.readFile(authCardPath, 'utf8');

  assert.ok(
    content.includes("typeof redirectParam === 'string' && isSafeInternalRedirect(redirectParam)"),
    'AuthSplitCard must narrow redirectParam to string before passing to loginWithGoogle'
  );
  assert.ok(
    content.includes('loginWithGoogle(targetDestination)'),
    'AuthSplitCard must pass narrowed targetDestination to loginWithGoogle'
  );
});
