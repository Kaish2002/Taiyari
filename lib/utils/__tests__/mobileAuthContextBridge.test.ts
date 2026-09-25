// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// Phase 4F-2: Expo Mobile AuthContext & Identity Bridge Test Suite
// Verifies:
// 1. No Clerk user -> unauthenticated state, profile null, profileId null
// 2. Clerk user with matching clerk_user_id -> profile resolved, profileId = profile.id
// 3. Clerk user with no matching profile -> no fabricated profile, controlled error/null state
// 4. Profile UUID !== Clerk user.id -> profileId remains the UUID
// 5. Clerk sign-out -> auth state & user queries cleared
// 6. User A -> User B -> profile switches correctly, no stale profile
// 7. Clerk token getter -> returns current Clerk token
// 8. Supabase Auth is no longer used by AuthContext
// ============================================================================

interface MockProfile {
  id: string; // Internal UUID
  email: string;
  name?: string;
  clerk_user_id?: string | null;
  target_exam_ids?: string[] | null;
}

interface MockClerkUser {
  id: string; // e.g. "user_2test123"
  fullName?: string | null;
  firstName?: string | null;
  primaryEmailAddress?: { emailAddress: string } | null;
  emailAddresses?: Array<{ emailAddress: string }>;
}

/**
 * Pure simulation of Mobile AuthContext identity bridge and lifecycle logic
 */
class MobileAuthContextSimulator {
  public isAuthLoaded: boolean = true;
  public isUserLoaded: boolean = true;
  public isSignedIn: boolean = false;
  public clerkUser: MockClerkUser | null = null;
  public clerkToken: string | null = null;

  public profile: MockProfile | null = null;
  public profileLoading: boolean = false;
  public currentTokenGetter: (() => Promise<string | null>) | null = null;
  public clearedQueryKeys: string[] = [];

  private profilesDatabase: MockProfile[] = [];

  constructor(initialProfiles: MockProfile[] = []) {
    this.profilesDatabase = [...initialProfiles];
  }

  // Token getter registration (simulating setClerkTokenGetter)
  public setTokenGetter(getter: (() => Promise<string | null>) | null) {
    this.currentTokenGetter = getter;
  }

  // Query cache removal (simulating queryClient.removeQueries)
  public removeQueries(queryKey: string) {
    this.clearedQueryKeys.push(queryKey);
  }

  // Simulated fetchProfile matching AuthContext
  public async fetchProfile(clerkId: string): Promise<MockProfile | null> {
    const match = this.profilesDatabase.find((p) => p.clerk_user_id === clerkId);
    return match ? { ...match } : null;
  }

  // Simulates the AuthContext primary useEffect lifecycle
  public async syncAuthState(newIsSignedIn: boolean, newClerkUser: MockClerkUser | null, token: string | null = null) {
    // Purge user queries on user switch or sign-out
    const USER_QUERY_KEYS = [
      "homeCompletedTargetTestIds",
      "homeInProgressTargetAttempt",
      "homeLatestCompletedTargetAttempt",
      "homePerformanceSummary",
      "mockTestsCompletedAttempts",
      "mockTestsInProgressAttempt",
      "userPerformanceSummary",
      "userBookmarks",
      "testAttemptResult",
      "testAttemptAnswers",
      "attemptQuestions",
    ];
    for (const key of USER_QUERY_KEYS) {
      this.removeQueries(key);
    }

    this.isSignedIn = newIsSignedIn;
    this.clerkUser = newClerkUser;
    this.clerkToken = token;

    if (this.isSignedIn) {
      this.setTokenGetter(async () => this.clerkToken);
    } else {
      this.setTokenGetter(null);
    }

    if (!this.isAuthLoaded || !this.isUserLoaded) {
      return;
    }

    if (!this.isSignedIn || !this.clerkUser) {
      this.profile = null;
      this.setTokenGetter(null);
      return;
    }

    this.profileLoading = true;
    const resolved = await this.fetchProfile(this.clerkUser.id);
    this.profile = resolved;
    this.profileLoading = false;
  }

  public async signOut() {
    this.isSignedIn = false;
    this.clerkUser = null;
    this.clerkToken = null;
    this.profile = null;
    this.setTokenGetter(null);

    const USER_QUERY_KEYS = [
      "homeCompletedTargetTestIds",
      "homeInProgressTargetAttempt",
      "homeLatestCompletedTargetAttempt",
      "homePerformanceSummary",
      "mockTestsCompletedAttempts",
      "mockTestsInProgressAttempt",
      "userPerformanceSummary",
      "userBookmarks",
      "testAttemptResult",
      "testAttemptAnswers",
      "attemptQuestions",
    ];
    for (const key of USER_QUERY_KEYS) {
      this.removeQueries(key);
    }
  }

  // Computed state getters matching AuthContext
  public get isAuthenticated(): boolean {
    return !!this.isSignedIn && !!this.clerkUser;
  }

  public get isLoading(): boolean {
    return !this.isAuthLoaded || !this.isUserLoaded || (!!this.isSignedIn && this.profileLoading);
  }

  public get profileId(): string | null {
    return this.profile?.id ?? null;
  }

  public get authUser() {
    if (!this.isAuthenticated || !this.clerkUser) return null;
    const primaryEmail =
      this.clerkUser.primaryEmailAddress?.emailAddress ||
      this.clerkUser.emailAddresses?.[0]?.emailAddress ||
      undefined;
    return {
      id: this.profile?.id || "",
      email: primaryEmail,
      name: this.profile?.name || this.clerkUser.fullName || this.clerkUser.firstName || primaryEmail?.split("@")[0] || "Aspirant",
      clerkId: this.clerkUser.id,
    };
  }

  public get authSession() {
    if (!this.isAuthenticated || !this.authUser || !this.profile) return null;
    return { user: this.authUser };
  }
}

// ============================================================================
// TESTS
// ============================================================================

test('1. No Clerk user -> unauthenticated state, profile null, profileId null, tokenGetter null', async () => {
  const sim = new MobileAuthContextSimulator([]);
  await sim.syncAuthState(false, null);

  assert.strictEqual(sim.isAuthenticated, false);
  assert.strictEqual(sim.isLoading, false);
  assert.strictEqual(sim.clerkUser, null);
  assert.strictEqual(sim.profile, null);
  assert.strictEqual(sim.profileId, null);
  assert.strictEqual(sim.authUser, null);
  assert.strictEqual(sim.authSession, null);
  assert.strictEqual(sim.currentTokenGetter, null);
});

test('2. Clerk user with matching clerk_user_id -> profile resolved, profileId = profile.id', async () => {
  const mockDbProfile: MockProfile = {
    id: 'f87a8b9e-4c21-4f32-8df9-2a819b671a10',
    email: 'student@example.com',
    name: 'Aspirant Student',
    clerk_user_id: 'user_clerk_student_123',
    target_exam_ids: ['amu-btech', 'jmi-btech'],
  };

  const sim = new MobileAuthContextSimulator([mockDbProfile]);
  const clerkUser: MockClerkUser = {
    id: 'user_clerk_student_123',
    fullName: 'Aspirant Student',
    primaryEmailAddress: { emailAddress: 'student@example.com' },
  };

  await sim.syncAuthState(true, clerkUser, 'jwt_mock_token_abc');

  assert.strictEqual(sim.isAuthenticated, true);
  assert.strictEqual(sim.isLoading, false);
  assert.deepStrictEqual(sim.profile, mockDbProfile);
  assert.strictEqual(sim.profileId, 'f87a8b9e-4c21-4f32-8df9-2a819b671a10');

  // Verify authUser compatibility adapter
  assert.ok(sim.authUser);
  assert.strictEqual(sim.authUser.id, 'f87a8b9e-4c21-4f32-8df9-2a819b671a10'); // Must be profile UUID
  assert.strictEqual(sim.authUser.clerkId, 'user_clerk_student_123');
  assert.strictEqual(sim.authUser.email, 'student@example.com');
  assert.strictEqual(sim.authUser.name, 'Aspirant Student');

  // Verify authSession compatibility adapter
  assert.ok(sim.authSession);
  assert.strictEqual(sim.authSession.user.id, 'f87a8b9e-4c21-4f32-8df9-2a819b671a10');
});

test('3. Clerk user with no matching profile -> no fabricated profile, controlled error/null state', async () => {
  const sim = new MobileAuthContextSimulator([]); // Empty DB - profile not yet synced by webhook
  const clerkUser: MockClerkUser = {
    id: 'user_brand_new_student',
    fullName: 'New Student',
    primaryEmailAddress: { emailAddress: 'new@example.com' },
  };

  await sim.syncAuthState(true, clerkUser, 'jwt_new_token');

  assert.strictEqual(sim.isAuthenticated, true);
  assert.strictEqual(sim.profile, null);
  assert.strictEqual(sim.profileId, null);

  // When profile is not resolved, authSession MUST be null to prevent accessing protected DB routes with empty UUID
  assert.strictEqual(sim.authSession, null);
  // authUser has empty UUID fallback
  assert.strictEqual(sim.authUser?.id, '');
});

test('4. Profile UUID !== Clerk user.id -> profileId strictly remains the database UUID', async () => {
  const dbUuid = '01928374-1234-7000-8000-0123456789ab';
  const clerkId = 'user_2xyz987654321';

  const mockDbProfile: MockProfile = {
    id: dbUuid,
    email: 'user@example.com',
    name: 'Verified User',
    clerk_user_id: clerkId,
  };

  const sim = new MobileAuthContextSimulator([mockDbProfile]);
  const clerkUser: MockClerkUser = {
    id: clerkId,
    fullName: 'Verified User',
  };

  await sim.syncAuthState(true, clerkUser, 'jwt_token');

  // Strict verification that profileId is NOT clerkId
  assert.notStrictEqual(sim.profileId, clerkId);
  assert.strictEqual(sim.profileId, dbUuid);
  assert.strictEqual(sim.authUser?.id, dbUuid);
  assert.strictEqual(sim.authUser?.clerkId, clerkId);
});

test('5. Clerk sign-out -> auth state cleared, tokenGetter cleared, user queries purged', async () => {
  const mockDbProfile: MockProfile = {
    id: '01928374-1234-7000-8000-0123456789ab',
    email: 'user@example.com',
    clerk_user_id: 'user_2xyz987654321',
  };

  const sim = new MobileAuthContextSimulator([mockDbProfile]);
  await sim.syncAuthState(true, { id: 'user_2xyz987654321' }, 'token_123');

  assert.strictEqual(sim.isAuthenticated, true);
  assert.ok(sim.currentTokenGetter);

  // Clear query tracker to verify sign-out purge
  sim.clearedQueryKeys = [];

  await sim.signOut();

  assert.strictEqual(sim.isAuthenticated, false);
  assert.strictEqual(sim.clerkUser, null);
  assert.strictEqual(sim.profile, null);
  assert.strictEqual(sim.profileId, null);
  assert.strictEqual(sim.authUser, null);
  assert.strictEqual(sim.authSession, null);
  assert.strictEqual(sim.currentTokenGetter, null);

  // Verify all authenticated cache keys were purged
  assert.ok(sim.clearedQueryKeys.includes('userBookmarks'));
  assert.ok(sim.clearedQueryKeys.includes('userPerformanceSummary'));
  assert.ok(sim.clearedQueryKeys.includes('mockTestsCompletedAttempts'));
});

test('6. User A -> User B -> profile switches correctly, no stale profile or queries', async () => {
  const profileA: MockProfile = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'usera@example.com',
    name: 'User A',
    clerk_user_id: 'user_clerk_A',
  };
  const profileB: MockProfile = {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'userb@example.com',
    name: 'User B',
    clerk_user_id: 'user_clerk_B',
  };

  const sim = new MobileAuthContextSimulator([profileA, profileB]);

  // Sign in User A
  await sim.syncAuthState(true, { id: 'user_clerk_A', fullName: 'User A' }, 'token_A');
  assert.strictEqual(sim.profileId, '11111111-1111-1111-1111-111111111111');
  assert.strictEqual(sim.authUser?.name, 'User A');

  // Switch to User B
  sim.clearedQueryKeys = [];
  await sim.syncAuthState(true, { id: 'user_clerk_B', fullName: 'User B' }, 'token_B');

  // Verify User B state
  assert.strictEqual(sim.profileId, '22222222-2222-2222-2222-222222222222');
  assert.strictEqual(sim.authUser?.name, 'User B');
  assert.strictEqual(sim.authUser?.id, '22222222-2222-2222-2222-222222222222');

  // Verify cache was purged during user switch
  assert.ok(sim.clearedQueryKeys.length > 0);
  assert.ok(sim.clearedQueryKeys.includes('homeCompletedTargetTestIds'));
});

test('7. Clerk token getter -> returns current Clerk token for Supabase customFetch', async () => {
  const sim = new MobileAuthContextSimulator([]);
  await sim.syncAuthState(true, { id: 'user_clerk_tokentest' }, 'mock_jwt_clerk_session_token_xyz');

  assert.ok(sim.currentTokenGetter);
  const retrievedToken = await sim.currentTokenGetter();
  assert.strictEqual(retrievedToken, 'mock_jwt_clerk_session_token_xyz');

  // When signed out, getter is null
  await sim.syncAuthState(false, null);
  assert.strictEqual(sim.currentTokenGetter, null);
});

test('8. Supabase Auth is no longer used by AuthContext (static source verification)', () => {
  const authContextPath = path.resolve(process.cwd(), 'mobile/src/context/AuthContext.tsx');
  const sourceCode = fs.readFileSync(authContextPath, 'utf8');

  // Must not import or call any supabase.auth.* methods
  assert.doesNotMatch(sourceCode, /supabase\.auth\./, 'AuthContext.tsx must not contain any supabase.auth.* calls');
  assert.doesNotMatch(sourceCode, /signInWithPassword/, 'AuthContext.tsx must not contain signInWithPassword');
  assert.doesNotMatch(sourceCode, /signInWithOAuth/, 'AuthContext.tsx must not contain signInWithOAuth');
  assert.doesNotMatch(sourceCode, /onAuthStateChange/, 'AuthContext.tsx must not contain onAuthStateChange');
  assert.doesNotMatch(sourceCode, /getSession/, 'AuthContext.tsx must not contain getSession');

  // Must use Clerk primitives
  assert.match(sourceCode, /from "@clerk\/clerk-expo"/, 'AuthContext.tsx must import from @clerk/clerk-expo');
  assert.match(sourceCode, /useClerkAuth/, 'AuthContext.tsx must use Clerk auth hook');
  assert.match(sourceCode, /useClerkUser/, 'AuthContext.tsx must use Clerk user hook');
  assert.match(sourceCode, /setClerkTokenGetter/, 'AuthContext.tsx must wire setClerkTokenGetter');

  // Must query profiles strictly by clerk_user_id
  assert.match(sourceCode, /\.eq\("clerk_user_id",\s*clerkId\)/, 'AuthContext.tsx must query profiles strictly by clerk_user_id');
});
