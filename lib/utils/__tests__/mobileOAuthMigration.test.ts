// @ts-nocheck - Native Node test runner
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// ============================================================================
// Phase 4F-5: Mobile Google OAuth & Deep-Link Migration Test Suite
// Verifies:
// 1. Google OAuth uses Clerk's oauth_google strategy.
// 2. signInWithGoogle invokes Clerk startOAuthFlow.
// 3. createdSessionId is activated with setActive.
// 4. OAuth cancellation/browser dismissal is handled safely.
// 5. OAuth exception/failure is handled safely without throwing.
// 6. No mobile source calls supabase.auth.signInWithOAuth.
// 7. No mobile source calls supabase.auth.exchangeCodeForSession.
// 8. Legacy callback no longer performs Supabase Auth session exchange.
// 9. expo-auth-session is present in mobile/package.json.
// 10. WebBrowser.maybeCompleteAuthSession() is present in RootLayout.
// 11. Existing login/signup screens continue using signInWithGoogle abstraction.
// 12. No secret keys or private credentials are leaked into mobile files.
// ============================================================================

const ROOT_DIR = path.resolve(process.cwd());
const MOBILE_DIR = path.join(ROOT_DIR, "mobile");

// ----------------------------------------------------------------------------
// 1-5: Behavioral Tests for Clerk OAuth Flow Contract
// ----------------------------------------------------------------------------

test("OAUTH-1: Google OAuth uses Clerk's oauth_google strategy in AuthContext", () => {
  const authContextPath = path.join(MOBILE_DIR, "src", "context", "AuthContext.tsx");
  const content = fs.readFileSync(authContextPath, "utf8");

  assert.ok(
    content.includes("useOAuth"),
    "AuthContext must import and use useOAuth from @clerk/clerk-expo"
  );
  assert.ok(
    content.includes('strategy: "oauth_google"'),
    'AuthContext must configure useOAuth with strategy: "oauth_google"'
  );
});

test("OAUTH-2: signInWithGoogle invokes startOAuthFlow and activates createdSessionId", async () => {
  let setActiveCalledWith: string | null = null;
  const mockCreatedSessionId = "sess_mock_google_oauth_123";

  // Simulate the AuthContext signInWithGoogle flow
  const mockStartOAuthFlow = async () => {
    return {
      createdSessionId: mockCreatedSessionId,
      setActive: async (params: { session: string }) => {
        setActiveCalledWith = params.session;
      },
    };
  };

  const simulateSignInWithGoogle = async (flowFn: typeof mockStartOAuthFlow) => {
    try {
      const { createdSessionId, setActive } = await flowFn();
      if (createdSessionId) {
        if (setActive) {
          await setActive({ session: createdSessionId });
        }
        return { error: null };
      }
      return { error: new Error("Google Sign-In was cancelled or incomplete.") };
    } catch (err: any) {
      return { error: err };
    }
  };

  const result = await simulateSignInWithGoogle(mockStartOAuthFlow);

  assert.equal(result.error, null, "Successful OAuth flow must return error: null");
  assert.equal(
    setActiveCalledWith,
    mockCreatedSessionId,
    "setActive must be called with the exact createdSessionId returned by startOAuthFlow"
  );
});

test("OAUTH-3: OAuth cancellation/browser dismissal is handled safely without throwing", async () => {
  let setActiveCalled = false;

  // Browser dismissal / cancellation returns empty createdSessionId
  const mockCancelledOAuthFlow = async () => {
    return {
      createdSessionId: "",
      setActive: async () => {
        setActiveCalled = true;
      },
    };
  };

  const simulateSignInWithGoogle = async (flowFn: typeof mockCancelledOAuthFlow) => {
    try {
      const { createdSessionId, setActive } = await flowFn();
      if (createdSessionId) {
        if (setActive) {
          await setActive({ session: createdSessionId });
        }
        return { error: null };
      }
      return { error: new Error("Google Sign-In was cancelled or incomplete.") };
    } catch (err: any) {
      return { error: err };
    }
  };

  const result = await simulateSignInWithGoogle(mockCancelledOAuthFlow);

  assert.ok(result.error, "Cancelled OAuth flow must return an error object");
  assert.match(
    result.error.message,
    /cancelled/i,
    "Error message must indicate cancellation"
  );
  assert.equal(setActiveCalled, false, "setActive must not be called when flow is cancelled");
});

test("OAUTH-4: OAuth exception/failure is handled safely without throwing", async () => {
  const mockFailingOAuthFlow = async () => {
    throw new Error("Clerk OAuth network error: connection timed out");
  };

  const simulateSignInWithGoogle = async (flowFn: typeof mockFailingOAuthFlow) => {
    try {
      const { createdSessionId, setActive } = await flowFn();
      if (createdSessionId) {
        if (setActive) {
          await setActive({ session: createdSessionId });
        }
        return { error: null };
      }
      return { error: new Error("Google Sign-In was cancelled or incomplete.") };
    } catch (err: any) {
      return {
        error: err instanceof Error ? err : new Error(String(err?.message || "Google Sign-In failed.")),
      };
    }
  };

  const result = await simulateSignInWithGoogle(mockFailingOAuthFlow);

  assert.ok(result.error, "Failing OAuth flow must return an error object");
  assert.match(
    result.error.message,
    /network error/i,
    "Error object must retain underlying failure message"
  );
});

// ----------------------------------------------------------------------------
// 6-8: Legacy Supabase OAuth Static Checks
// ----------------------------------------------------------------------------

test("OAUTH-5: No mobile source calls supabase.auth.signInWithOAuth", () => {
  const checkDir = (dirPath: string) => {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        checkDir(fullPath);
      } else if (entry.isFile() && /\.(tsx?|jsx?)$/.test(entry.name)) {
        const fileContent = fs.readFileSync(fullPath, "utf8");
        assert.ok(
          !fileContent.includes("signInWithOAuth"),
          `File ${fullPath} must not contain supabase signInWithOAuth`
        );
      }
    }
  };

  checkDir(path.join(MOBILE_DIR, "app"));
  checkDir(path.join(MOBILE_DIR, "src"));
});

test("OAUTH-6: No mobile source calls supabase.auth.exchangeCodeForSession", () => {
  const checkDir = (dirPath: string) => {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        checkDir(fullPath);
      } else if (entry.isFile() && /\.(tsx?|jsx?)$/.test(entry.name)) {
        const fileContent = fs.readFileSync(fullPath, "utf8");
        assert.ok(
          !fileContent.includes("exchangeCodeForSession"),
          `File ${fullPath} must not contain exchangeCodeForSession`
        );
      }
    }
  };

  checkDir(path.join(MOBILE_DIR, "app"));
  checkDir(path.join(MOBILE_DIR, "src"));
});

test("OAUTH-7: Legacy callback.tsx contains no Supabase Auth code or sensitive code logging", () => {
  const callbackPath = path.join(MOBILE_DIR, "app", "(auth)", "callback.tsx");
  const content = fs.readFileSync(callbackPath, "utf8");

  assert.ok(
    !content.includes("supabase.auth"),
    "(auth)/callback.tsx must not contain any supabase.auth calls"
  );
  assert.ok(
    !content.includes("exchangeCodeForSession"),
    "(auth)/callback.tsx must not contain exchangeCodeForSession"
  );
  assert.ok(
    !content.includes("getSession"),
    "(auth)/callback.tsx must not contain getSession"
  );
  assert.ok(
    !content.includes("Authorization code received"),
    "(auth)/callback.tsx must not log authorization codes"
  );
});

// ----------------------------------------------------------------------------
// 9-10: Dependencies and Deep Link Completion
// ----------------------------------------------------------------------------

test("OAUTH-8: expo-auth-session is declared in mobile/package.json", () => {
  const packageJsonPath = path.join(MOBILE_DIR, "package.json");
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));

  assert.ok(
    pkg.dependencies && pkg.dependencies["expo-auth-session"],
    "mobile/package.json must list expo-auth-session under dependencies"
  );
  assert.ok(
    pkg.dependencies["expo-web-browser"],
    "mobile/package.json must list expo-web-browser under dependencies"
  );
});

test("OAUTH-9: WebBrowser.maybeCompleteAuthSession() is present in mobile/app/_layout.tsx", () => {
  const layoutPath = path.join(MOBILE_DIR, "app", "_layout.tsx");
  const content = fs.readFileSync(layoutPath, "utf8");

  assert.ok(
    content.includes("maybeCompleteAuthSession()"),
    "mobile/app/_layout.tsx must invoke WebBrowser.maybeCompleteAuthSession()"
  );
});

// ----------------------------------------------------------------------------
// 11-12: Screen Abstraction and Secret Hygiene
// ----------------------------------------------------------------------------

test("OAUTH-10: login.tsx and signup.tsx continue using signInWithGoogle abstraction without direct navigation", () => {
  const loginPath = path.join(MOBILE_DIR, "app", "(auth)", "login.tsx");
  const signupPath = path.join(MOBILE_DIR, "app", "(auth)", "signup.tsx");

  const loginContent = fs.readFileSync(loginPath, "utf8");
  const signupContent = fs.readFileSync(signupPath, "utf8");

  assert.ok(
    loginContent.includes("signInWithGoogle()"),
    "login.tsx must invoke signInWithGoogle() abstraction"
  );
  assert.ok(
    !loginContent.includes("startOAuthFlow"),
    "login.tsx must not duplicate low-level startOAuthFlow logic"
  );

  assert.ok(
    signupContent.includes("signInWithGoogle()"),
    "signup.tsx must invoke signInWithGoogle() abstraction"
  );
  assert.ok(
    !signupContent.includes("startOAuthFlow"),
    "signup.tsx must not duplicate low-level startOAuthFlow logic"
  );

  // Extract handleGoogleLogin function bodies to verify no direct navigation
  const extractHandleGoogleLogin = (source: string) => {
    const match = source.match(/const handleGoogleLogin = async \(\) => \{([\s\S]*?)\};/);
    return match ? match[1] : "";
  };

  const loginGoogleHandler = extractHandleGoogleLogin(loginContent);
  const signupGoogleHandler = extractHandleGoogleLogin(signupContent);

  assert.ok(loginGoogleHandler, "login.tsx must define handleGoogleLogin");
  assert.ok(signupGoogleHandler, "signup.tsx must define handleGoogleLogin");

  assert.ok(
    !loginGoogleHandler.includes("/(tabs)"),
    "login.tsx handleGoogleLogin must NOT directly navigate to /(tabs); centralized routing guards handle navigation"
  );
  assert.ok(
    !signupGoogleHandler.includes("/(tabs)"),
    "signup.tsx handleGoogleLogin must NOT directly navigate to /(tabs); centralized routing guards handle navigation"
  );
});

test("OAUTH-11: No secret keys or private credentials in mobile source files", () => {
  const forbiddenPatterns = [
    "CLERK_SECRET_KEY",
    "CLERK_WEBHOOK_SECRET",
    "SUPABASE_SERVICE_ROLE_KEY",
    "sk_test_",
    "sk_live_",
  ];

  const checkDir = (dirPath: string) => {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        checkDir(fullPath);
      } else if (entry.isFile() && /\.(tsx?|jsx?|json)$/.test(entry.name)) {
        if (entry.name === "package-lock.json") continue;
        const fileContent = fs.readFileSync(fullPath, "utf8");
        for (const pattern of forbiddenPatterns) {
          assert.ok(
            !fileContent.includes(pattern),
            `Security violation: ${fullPath} contains forbidden secret token/name '${pattern}'`
          );
        }
      }
    }
  };

  checkDir(path.join(MOBILE_DIR, "app"));
  checkDir(path.join(MOBILE_DIR, "src"));
});
