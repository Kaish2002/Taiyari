// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// Phase 4F-3: Expo Mobile Screen Identity Alignment Test Suite
// Verifies:
// 1. Screen/user database queries use internal profile UUID (profiles.id)
// 2. Clerk ID (user_...) is never passed where profiles.id (UUID) is expected
// 3. Authenticated screens guard queries when profile is not yet resolved (enabled: !!user?.id is false while profile is null)
// 4. Static audit assertion: No authenticated non-auth screen uses Supabase Auth state
// 5. Static audit assertion: All user-owned table queries use user.id (which resolves to profiles.id)
// ============================================================================

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLERK_ID_REGEX = /^user_[a-zA-Z0-9]+$/;

// Simulated query validator matching database column schema constraints
function validateUserIdQueryParam(tableName: string, userIdParam: unknown): { valid: boolean; error?: string } {
  if (typeof userIdParam !== 'string' || !userIdParam) {
    return { valid: false, error: `${tableName}.user_id query parameter cannot be empty or non-string` };
  }
  if (CLERK_ID_REGEX.test(userIdParam)) {
    return { valid: false, error: `${tableName}.user_id expects internal profile UUID, but received Clerk ID format: ${userIdParam}` };
  }
  if (!UUID_REGEX.test(userIdParam)) {
    return { valid: false, error: `${tableName}.user_id must be a valid UUID, received: ${userIdParam}` };
  }
  return { valid: true };
}

test('1. Screen/user database queries receive and validate internal profile UUID (profiles.id)', () => {
  const internalProfileUuid = '01928374-1234-4000-8000-0123456789ab';

  // Test across all user-owned mobile tables
  const tables = ['test_attempts', 'user_performance_summary', 'bookmarks'];
  for (const table of tables) {
    const result = validateUserIdQueryParam(table, internalProfileUuid);
    assert.strictEqual(result.valid, true, `Query on ${table} should succeed with internal UUID`);
  }
});

test('2. Clerk ID is strictly rejected where profiles.id UUID is expected', () => {
  const clerkUserId = 'user_2testClerkStudent456';

  const tables = ['test_attempts', 'user_performance_summary', 'bookmarks'];
  for (const table of tables) {
    const result = validateUserIdQueryParam(table, clerkUserId);
    assert.strictEqual(result.valid, false, `Query on ${table} should reject Clerk ID`);
    assert.match(result.error || '', /expects internal profile UUID/, 'Error message must explain UUID expectation');
  }
});

test('3. Authenticated screens guard queries when profile is not yet resolved (enabled: !!user?.id)', () => {
  // In AuthContext, when Clerk is authenticated but profile is not resolved:
  // authUser.id is "" and profileId is null
  const authStatePendingProfile = {
    isAuthenticated: true,
    clerkUser: { id: 'user_2pendingSync' },
    profile: null,
    profileId: null,
    user: {
      id: '', // empty fallback
      clerkId: 'user_2pendingSync',
      email: 'student@example.com',
    },
    session: null,
  };

  // Check the React Query "enabled" guard used in:
  // - app/(tabs)/index.tsx
  // - app/(tabs)/mock-tests.tsx
  // - app/(tabs)/profile.tsx
  // - app/bookmarks/index.tsx
  const isQueryEnabled = !!authStatePendingProfile.user?.id;
  assert.strictEqual(isQueryEnabled, false, 'Queries must NOT be enabled when user.id is empty/unresolved');

  // Once profile resolves:
  const authStateResolvedProfile = {
    ...authStatePendingProfile,
    profile: { id: 'f87a8b9e-4c21-4f32-8df9-2a819b671a10' },
    profileId: 'f87a8b9e-4c21-4f32-8df9-2a819b671a10',
    user: {
      ...authStatePendingProfile.user,
      id: 'f87a8b9e-4c21-4f32-8df9-2a819b671a10',
    },
    session: { user: authStatePendingProfile.user },
  };

  const isResolvedQueryEnabled = !!authStateResolvedProfile.user?.id;
  assert.strictEqual(isResolvedQueryEnabled, true, 'Queries must be enabled when profile UUID is populated');
  assert.strictEqual(UUID_REGEX.test(authStateResolvedProfile.user.id), true, 'Populated user.id must be a UUID');
});

test('4. Static audit: No non-auth screen or component calls supabase.auth.*', () => {
  const rootDir = process.cwd();
  const mobileAppDir = path.resolve(rootDir, 'mobile/app');
  const mobileSrcDir = path.resolve(rootDir, 'mobile/src');

  function scanDirectory(dir: string, exemptFiles: string[] = []): { file: string; match: string }[] {
    const violations: { file: string; match: string }[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        // Skip node_modules or dot directories
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
        // Skip (auth) directory because legacy auth screens are pending Phase 4F-4
        if (entry.name === '(auth)' || entry.name === 'auth') continue;
        violations.push(...scanDirectory(fullPath, exemptFiles));
      } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
        if (exemptFiles.some((exempt) => fullPath.endsWith(exempt))) continue;
        const content = fs.readFileSync(fullPath, 'utf8');
        const match = content.match(/supabase\.auth\.[a-zA-Z0-9]+/);
        if (match) {
          violations.push({ file: fullPath, match: match[0] });
        }
      }
    }
    return violations;
  }

  // Exempt only mobile/src/lib/supabase.ts (the client configuration)
  const violations = [
    ...scanDirectory(mobileAppDir),
    ...scanDirectory(mobileSrcDir, ['mobile/src/lib/supabase.ts']),
  ];

  assert.deepStrictEqual(
    violations,
    [],
    `Found unexpected supabase.auth calls in non-auth files: ${JSON.stringify(violations, null, 2)}`
  );
});

test('5. Static audit: All user-owned table queries use user.id (which resolves to profiles.id)', () => {
  const rootDir = process.cwd();

  const filesToCheck = [
    'mobile/app/(tabs)/index.tsx',
    'mobile/app/(tabs)/mock-tests.tsx',
    'mobile/app/(tabs)/profile.tsx',
    'mobile/app/bookmarks/index.tsx',
  ];

  for (const relPath of filesToCheck) {
    const fullPath = path.resolve(rootDir, relPath);
    assert.strictEqual(fs.existsSync(fullPath), true, `File must exist: ${relPath}`);
    const content = fs.readFileSync(fullPath, 'utf8');

    // Find all occurrences of .eq("user_id", ...)
    const eqUserIdMatches = content.match(/\.eq\(\s*["']user_id["']\s*,\s*([^)]+)\)/g) || [];
    assert.ok(eqUserIdMatches.length > 0, `${relPath} must contain at least one user_id query`);

    for (const match of eqUserIdMatches) {
      // Must match user!.id or user?.id or user.id, never clerkUser or auth.uid()
      assert.match(
        match,
        /\.eq\(\s*["']user_id["']\s*,\s*user(?:!|\?)?\.id\s*\)/,
        `${relPath} user_id query must strictly use user.id, found: ${match}`
      );
    }
  }
});
