/**
 * Server-side helper to determine whether an active Clerk authentication context
 * contains verified second-factor (MFA) evidence for the current session.
 *
 * A valid Clerk second-factor condition is:
 * Array.isArray(factorVerificationAge)
 * && typeof factorVerificationAge[1] === 'number'
 * && !Number.isNaN(factorVerificationAge[1])
 * && factorVerificationAge[1] >= 0
 *
 * Fails closed for:
 * - null
 * - undefined
 * - -1 (second factor not verified)
 * - NaN
 * - malformed values
 */
export function hasVerifiedClerkSecondFactor(
  authOrFva:
    | { factorVerificationAge?: [number, number] | null }
    | [number, number]
    | null
    | undefined
): boolean {
  if (!authOrFva) {
    return false;
  }

  const fva = Array.isArray(authOrFva)
    ? authOrFva
    : (authOrFva as { factorVerificationAge?: [number, number] | null }).factorVerificationAge;

  if (!fva || !Array.isArray(fva) || fva.length < 2) {
    return false;
  }

  const secondFactorAge = fva[1];

  return (
    typeof secondFactorAge === 'number' &&
    Number.isFinite(secondFactorAge) &&
    secondFactorAge >= 0
  );
}
