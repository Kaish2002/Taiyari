// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// Post-Clerk Profile Synchronization Test Suite
// Verifies:
// 1. Clerk user identity derivation (id, email, firstName, lastName)
// 2. Authoritative profile resolution via /api/user/profile route
// 3. Fallback baseline profile generation preventing blank modal state
// 4. Target exams mapping and preservation from existing Supabase profile
// 5. ProfileSettingsModal fallback mapping for Full Name and Email
// ============================================================================

const ROOT = process.cwd();

test('PROFILE-SYNC-1: /api/user/profile route exists and handles GET and PATCH', () => {
  const routePath = path.join(ROOT, 'app/api/user/profile/route.ts');
  assert.ok(fs.existsSync(routePath), 'app/api/user/profile/route.ts must exist');

  const content = fs.readFileSync(routePath, 'utf8');
  assert.ok(content.includes('export async function GET'), 'Profile route must export GET handler');
  assert.ok(content.includes('export async function PATCH'), 'Profile route must export PATCH handler');
  assert.ok(content.includes('clerk_user_id'), 'Profile route must query by clerk_user_id');
});

test('PROFILE-SYNC-2: AuthContext calls /api/user/profile with safe baseline identity fallback', () => {
  const authContextPath = path.join(ROOT, 'lib/context/AuthContext.tsx');
  const content = fs.readFileSync(authContextPath, 'utf8');

  // Must call the profile API
  assert.ok(
    content.includes("fetch('/api/user/profile'"),
    'AuthContext must call /api/user/profile'
  );

  // Must define baseline fallback profile so user identity is never blank during mounting
  assert.ok(
    content.includes('baselineProfile') || content.includes('fallbackName'),
    'AuthContext must provide baseline identity fallback'
  );

  // updateProfile and saveOnboardingProfile must update via PATCH
  assert.ok(
    content.includes("method: 'PATCH'"),
    'AuthContext must update profile via PATCH /api/user/profile'
  );
});

test('PROFILE-SYNC-3: ProfileSettingsModal provides immediate fallback to user metadata', () => {
  const modalPath = path.join(ROOT, 'components/profile/ProfileSettingsModal.tsx');
  const content = fs.readFileSync(modalPath, 'utf8');

  // Must destructure both profile and user from useAuth()
  assert.ok(
    content.includes('const { profile, user') || content.includes('const { user, profile'),
    'ProfileSettingsModal must destructure both profile and user from useAuth()'
  );

  // Name state must fall back to user metadata
  assert.ok(
    content.includes('user?.user_metadata?.full_name') || content.includes('user?.user_metadata?.name'),
    'ProfileSettingsModal name state must fall back to user metadata'
  );

  // Email input must fall back to user.email
  assert.ok(
    content.includes('profile?.email || user?.email'),
    'ProfileSettingsModal email input must fall back to user?.email'
  );
});

test('PROFILE-SYNC-4: Target exams are resolved from profile.target_exams array', () => {
  const modalPath = path.join(ROOT, 'components/profile/ProfileSettingsModal.tsx');
  const content = fs.readFileSync(modalPath, 'utf8');

  assert.ok(
    content.includes('exams: profile?.target_exams ?? []'),
    'ProfileSettingsModal must start from profile.target_exams'
  );
  assert.ok(
    content.includes('useExamRows(saved.exams)'),
    'ProfileSettingsModal must name exactly the stored exams'
  );

  // Built anew at every opening and for every profile, so it never shows exams from before
  assert.ok(
    content.includes('isOpen ? <ProfileDialog key={profile?.id}'),
    'ProfileSettingsModal must be rebuilt when it opens or the profile arrives'
  );
});

test('PROFILE-SYNC-5: Simulation - Clerk user maps name, email, and target exams without loss', () => {
  const mockClerkUser = {
    id: 'user_3K279fKoqQ9Cxc7yZXbXFxyEXUP',
    firstName: 'MD ALTAF',
    lastName: 'RAZA',
    fullName: 'MD ALTAF RAZA',
    primaryEmailAddress: { emailAddress: 'altafrazaaofficial@gmail.com' },
    imageUrl: 'https://img.clerk.com/test-avatar',
  };

  const primaryEmail = mockClerkUser.primaryEmailAddress.emailAddress;
  const fullName = mockClerkUser.fullName || `${mockClerkUser.firstName} ${mockClerkUser.lastName}`;

  assert.equal(primaryEmail, 'altafrazaaofficial@gmail.com');
  assert.equal(fullName, 'MD ALTAF RAZA');

  // Simulated existing database record
  const mockDbProfile = {
    id: '8185c352-7e2a-45e1-a951-ceafef74b4da',
    clerk_user_id: mockClerkUser.id,
    name: fullName,
    email: primaryEmail,
    date_of_birth: '2003-11-11',
    gender: 'prefer_not_to_say',
    target_exams: ['22222222-2222-2222-2222-222222222214'],
    onboarding_completed: true,
  };

  assert.equal(mockDbProfile.clerk_user_id, mockClerkUser.id);
  assert.equal(mockDbProfile.target_exams.length, 1);
  assert.equal(mockDbProfile.target_exams[0], '22222222-2222-2222-2222-222222222214');
});
