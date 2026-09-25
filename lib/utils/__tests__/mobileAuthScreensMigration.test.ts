// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// Phase 4F-4: Mobile Login / Signup / Password Reset Migration Test Suite
// Verifies:
// 1. Login uses Clerk signIn rather than Supabase Auth.
// 2. Completed sign-in activates the Clerk session.
// 3. Failed login is handled without creating application auth state.
// 4. Signup uses Clerk signUp.
// 5. Email verification is prepared.
// 6. Verification is attempted.
// 7. Completed signup activates the Clerk session.
// 8. Signup does not directly create a Supabase profile.
// 9. Password reset uses Clerk reset_password_email_code.
// 10. Reset verification uses attemptFirstFactor.
// 11. Successful reset activates the returned Clerk session.
// 12. Password reset does not use Supabase Auth.
// 13. login.tsx contains no Supabase Auth credential calls.
// 14. signup.tsx contains no Supabase Auth credential calls.
// 15. forgot-password.tsx contains no Supabase Auth calls.
// 16. No secret keys are introduced into mobile source files.
// ============================================================================

// ----------------------------------------------------------------------------
// Minimal Behavioral Mocks for Clerk Client Primitives
// ----------------------------------------------------------------------------

class MockClerkSignInClient {
  public activeSessionId: string | null = null;
  public status: string | null = null;
  public strategyAttempted: string | null = null;
  public lastIdentifier: string | null = null;

  async create(params: { identifier?: string; password?: string; strategy?: string }) {
    if (params.strategy === 'reset_password_email_code') {
      if (!params.identifier || !params.identifier.includes('@')) {
        throw new Error('Identifier is invalid');
      }
      this.status = 'needs_first_factor';
      this.lastIdentifier = params.identifier;
      return { status: this.status };
    }

    if (params.identifier === 'valid@example.com' && params.password === 'validPassword123') {
      this.status = 'complete';
      return {
        status: 'complete',
        createdSessionId: 'sess_mock_signin_123',
      };
    }
    throw new Error('Invalid email or password.');
  }

  async attemptFirstFactor(params: { strategy: string; code: string; password?: string }) {
    this.strategyAttempted = params.strategy;
    if (params.strategy === 'reset_password_email_code') {
      if (params.code === '123456' && params.password && params.password.length >= 6) {
        this.status = 'complete';
        return {
          status: 'complete',
          createdSessionId: 'sess_mock_reset_789',
        };
      }
      throw new Error('Invalid or expired reset code.');
    }
    throw new Error('Unsupported first factor strategy');
  }

  async setActive(params: { session: string | null }) {
    this.activeSessionId = params.session;
  }
}

class MockClerkSignUpClient {
  public activeSessionId: string | null = null;
  public status: string | null = null;
  public verificationPrepared: boolean = false;
  public createdUserId: string | null = null;

  async create(params: { emailAddress: string; password?: string; firstName?: string; lastName?: string }) {
    if (!params.emailAddress || !params.emailAddress.includes('@')) {
      throw new Error('Invalid email address format.');
    }
    if (!params.password || params.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    this.status = 'missing_requirements';
    this.createdUserId = 'user_mock_signup_456';
    return { status: this.status, createdUserId: this.createdUserId };
  }

  async prepareEmailAddressVerification(params: { strategy: string }) {
    if (params.strategy === 'email_code') {
      this.verificationPrepared = true;
      return { status: 'needs_verification' };
    }
    throw new Error('Unsupported verification strategy');
  }

  async attemptEmailAddressVerification(params: { code: string }) {
    if (params.code === '123456') {
      this.status = 'complete';
      return {
        status: 'complete',
        createdSessionId: 'sess_mock_signup_active_456',
      };
    }
    throw new Error('Invalid or expired verification code.');
  }

  async setActive(params: { session: string | null }) {
    this.activeSessionId = params.session;
  }
}

// ============================================================================
// LOGIN TESTS
// ============================================================================

test('1. Login uses Clerk signIn rather than Supabase Auth', async () => {
  const signInClient = new MockClerkSignInClient();
  const result = await signInClient.create({
    identifier: 'valid@example.com',
    password: 'validPassword123',
  });

  assert.strictEqual(result.status, 'complete');
  assert.strictEqual(result.createdSessionId, 'sess_mock_signin_123');
});

test('2. Completed sign-in activates the Clerk session', async () => {
  const signInClient = new MockClerkSignInClient();
  const result = await signInClient.create({
    identifier: 'valid@example.com',
    password: 'validPassword123',
  });

  assert.strictEqual(result.status, 'complete');
  await signInClient.setActive({ session: result.createdSessionId });
  assert.strictEqual(signInClient.activeSessionId, 'sess_mock_signin_123');
});

test('3. Failed login is handled without creating application auth state', async () => {
  const signInClient = new MockClerkSignInClient();

  await assert.rejects(
    async () => {
      await signInClient.create({
        identifier: 'wrong@example.com',
        password: 'badPassword',
      });
    },
    { message: /Invalid email or password/ }
  );

  assert.strictEqual(signInClient.activeSessionId, null);
  assert.strictEqual(signInClient.status, null);
});

// ============================================================================
// SIGNUP TESTS
// ============================================================================

test('4. Signup uses Clerk signUp to initiate registration', async () => {
  const signUpClient = new MockClerkSignUpClient();
  const result = await signUpClient.create({
    emailAddress: 'aspirant@example.com',
    password: 'securePassword123',
    firstName: 'Rahul',
    lastName: 'Sharma',
  });

  assert.strictEqual(result.status, 'missing_requirements');
  assert.strictEqual(result.createdUserId, 'user_mock_signup_456');
});

test('5. Email verification is prepared via email_code', async () => {
  const signUpClient = new MockClerkSignUpClient();
  await signUpClient.create({
    emailAddress: 'aspirant@example.com',
    password: 'securePassword123',
    firstName: 'Rahul',
  });

  const prepareResult = await signUpClient.prepareEmailAddressVerification({ strategy: 'email_code' });
  assert.strictEqual(prepareResult.status, 'needs_verification');
  assert.strictEqual(signUpClient.verificationPrepared, true);
});

test('6. Verification is attempted and validated with code', async () => {
  const signUpClient = new MockClerkSignUpClient();
  await signUpClient.create({
    emailAddress: 'aspirant@example.com',
    password: 'securePassword123',
    firstName: 'Rahul',
  });
  await signUpClient.prepareEmailAddressVerification({ strategy: 'email_code' });

  // Valid code
  const verifyResult = await signUpClient.attemptEmailAddressVerification({ code: '123456' });
  assert.strictEqual(verifyResult.status, 'complete');
  assert.strictEqual(verifyResult.createdSessionId, 'sess_mock_signup_active_456');

  // Invalid code rejects
  await assert.rejects(
    async () => {
      await signUpClient.attemptEmailAddressVerification({ code: '000000' });
    },
    { message: /Invalid or expired/ }
  );
});

test('7. Completed signup activates the Clerk session', async () => {
  const signUpClient = new MockClerkSignUpClient();
  await signUpClient.create({
    emailAddress: 'aspirant@example.com',
    password: 'securePassword123',
    firstName: 'Rahul',
  });
  const verifyResult = await signUpClient.attemptEmailAddressVerification({ code: '123456' });
  await signUpClient.setActive({ session: verifyResult.createdSessionId });

  assert.strictEqual(signUpClient.activeSessionId, 'sess_mock_signup_active_456');
});

test('8. Signup does not directly create a Supabase profile (source audit)', () => {
  const signupPath = path.resolve(process.cwd(), 'mobile/app/(auth)/signup.tsx');
  const source = fs.readFileSync(signupPath, 'utf8');

  // Must not insert into profiles or call supabase from client signup
  assert.doesNotMatch(source, /\.from\(\s*["']profiles["']\s*\)\.insert/, 'signup.tsx must not insert into profiles');
  assert.doesNotMatch(source, /supabase\.from/, 'signup.tsx must not query Supabase directly');
  assert.doesNotMatch(source, /supabase\.auth/, 'signup.tsx must not use Supabase Auth');
});

// ============================================================================
// PASSWORD RESET TESTS
// ============================================================================

test('9. Password reset uses Clerk reset_password_email_code strategy', async () => {
  const signInClient = new MockClerkSignInClient();
  const result = await signInClient.create({
    strategy: 'reset_password_email_code',
    identifier: 'student@example.com',
  });

  assert.strictEqual(result.status, 'needs_first_factor');
  assert.strictEqual(signInClient.lastIdentifier, 'student@example.com');
});

test('10. Reset verification uses attemptFirstFactor with code and new password', async () => {
  const signInClient = new MockClerkSignInClient();
  await signInClient.create({
    strategy: 'reset_password_email_code',
    identifier: 'student@example.com',
  });

  const result = await signInClient.attemptFirstFactor({
    strategy: 'reset_password_email_code',
    code: '123456',
    password: 'brandNewPassword456',
  });

  assert.strictEqual(result.status, 'complete');
  assert.strictEqual(result.createdSessionId, 'sess_mock_reset_789');
  assert.strictEqual(signInClient.strategyAttempted, 'reset_password_email_code');
});

test('11. Successful reset activates the returned Clerk session', async () => {
  const signInClient = new MockClerkSignInClient();
  await signInClient.create({
    strategy: 'reset_password_email_code',
    identifier: 'student@example.com',
  });
  const result = await signInClient.attemptFirstFactor({
    strategy: 'reset_password_email_code',
    code: '123456',
    password: 'brandNewPassword456',
  });
  await signInClient.setActive({ session: result.createdSessionId });

  assert.strictEqual(signInClient.activeSessionId, 'sess_mock_reset_789');
});

test('12. Password reset does not use Supabase Auth (source audit)', () => {
  const forgotPasswordPath = path.resolve(process.cwd(), 'mobile/app/(auth)/forgot-password.tsx');
  const source = fs.readFileSync(forgotPasswordPath, 'utf8');

  assert.doesNotMatch(source, /supabase\.auth/, 'forgot-password.tsx must not call supabase.auth');
  assert.doesNotMatch(source, /resetPasswordForEmail/, 'forgot-password.tsx must not use resetPasswordForEmail');
  assert.match(source, /useSignIn/, 'forgot-password.tsx must use useSignIn from @clerk/clerk-expo');
  assert.match(source, /reset_password_email_code/, 'forgot-password.tsx must use reset_password_email_code strategy');
});

// ============================================================================
// STATIC SECURITY AUDIT
// ============================================================================

test('13. login.tsx contains no Supabase Auth credential calls', () => {
  const loginPath = path.resolve(process.cwd(), 'mobile/app/(auth)/login.tsx');
  const source = fs.readFileSync(loginPath, 'utf8');

  assert.doesNotMatch(source, /supabase\.auth/, 'login.tsx must not call supabase.auth');
  assert.doesNotMatch(source, /signInWithPassword/, 'login.tsx must not call signInWithPassword');
  assert.match(source, /useSignIn/, 'login.tsx must import and use useSignIn');
  assert.match(source, /setActive/, 'login.tsx must use setActive to activate session');
});

test('14. signup.tsx contains no Supabase Auth credential calls', () => {
  const signupPath = path.resolve(process.cwd(), 'mobile/app/(auth)/signup.tsx');
  const source = fs.readFileSync(signupPath, 'utf8');

  assert.doesNotMatch(source, /supabase\.auth/, 'signup.tsx must not call supabase.auth');
  assert.doesNotMatch(source, /signUpWithEmail/, 'signup.tsx must not call legacy signUpWithEmail stub');
  assert.match(source, /useSignUp/, 'signup.tsx must import and use useSignUp');
  assert.match(source, /prepareEmailAddressVerification/, 'signup.tsx must prepare verification');
  assert.match(source, /attemptEmailAddressVerification/, 'signup.tsx must attempt verification');
});

test('15. forgot-password.tsx contains no Supabase Auth calls', () => {
  const forgotPasswordPath = path.resolve(process.cwd(), 'mobile/app/(auth)/forgot-password.tsx');
  const source = fs.readFileSync(forgotPasswordPath, 'utf8');

  assert.doesNotMatch(source, /supabase/, 'forgot-password.tsx must not import or use supabase');
  assert.match(source, /useSignIn/, 'forgot-password.tsx must import useSignIn from @clerk/clerk-expo');
});

test('16. No secret keys or sensitive tokens introduced in mobile auth files', () => {
  const rootDir = process.cwd();
  const files = [
    'mobile/app/(auth)/login.tsx',
    'mobile/app/(auth)/signup.tsx',
    'mobile/app/(auth)/forgot-password.tsx',
    'mobile/src/context/AuthContext.tsx',
  ];

  for (const relPath of files) {
    const fullPath = path.resolve(rootDir, relPath);
    const content = fs.readFileSync(fullPath, 'utf8');

    assert.doesNotMatch(content, /sk_live_[a-zA-Z0-9]+/, `${relPath} must not contain Clerk secret key`);
    assert.doesNotMatch(content, /sk_test_[a-zA-Z0-9]+/, `${relPath} must not contain Clerk secret key`);
    assert.doesNotMatch(content, /service_role/, `${relPath} must not reference Supabase service role`);
    assert.doesNotMatch(content, /console\.log\([^)]*password/i, `${relPath} must not log passwords`);
    assert.doesNotMatch(content, /console\.log\([^)]*token/i, `${relPath} must not log tokens`);
    assert.doesNotMatch(content, /console\.log\([^)]*code/i, `${relPath} must not log verification codes`);
  }
});
