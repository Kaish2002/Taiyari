import { SupabaseClient } from '@supabase/supabase-js';

export interface MfaStatus {
  currentLevel: 'aal1' | 'aal2' | null;
  nextLevel: 'aal1' | 'aal2' | null;
  isEnrolled: boolean;
  verifiedFactorId?: string;
  unverifiedFactorIds: string[];
  totpFactors: Array<{
    id: string;
    friendly_name?: string;
    factor_type: string;
    status: 'verified' | 'unverified';
    created_at: string;
    updated_at: string;
  }>;
}

export interface TotpEnrollmentData {
  factorId: string;
  qrCode: string;
  qrCodeSvg: string;
  secret: string;
  uri: string;
}

/**
 * Retrieves the current Authenticator Assurance Level (AAL) and factor status for the active session.
 */
export async function getAdminMfaStatus(supabaseClient: SupabaseClient): Promise<{
  data: MfaStatus | null;
  error: any;
}> {
  try {
    const [aalRes, factorsRes] = await Promise.all([
      supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel(),
      supabaseClient.auth.mfa.listFactors(),
    ]);

    if (aalRes.error) return { data: null, error: aalRes.error };
    if (factorsRes.error) return { data: null, error: factorsRes.error };

    const totpFactors = (factorsRes.data?.totp || []).map((f: any) => ({
      id: f.id,
      friendly_name: f.friendly_name,
      factor_type: f.factor_type,
      status: f.status as 'verified' | 'unverified',
      created_at: f.created_at,
      updated_at: f.updated_at,
    }));

    const verifiedFactor = totpFactors.find((f: any) => f.status === 'verified');
    const unverifiedFactors = totpFactors.filter((f: any) => f.status === 'unverified');

    return {
      data: {
        currentLevel: aalRes.data.currentLevel as 'aal1' | 'aal2' | null,
        nextLevel: aalRes.data.nextLevel as 'aal1' | 'aal2' | null,
        isEnrolled: Boolean(verifiedFactor),
        verifiedFactorId: verifiedFactor?.id,
        unverifiedFactorIds: unverifiedFactors.map((f: any) => f.id),
        totpFactors,
      },
      error: null,
    };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export const DEFAULT_ADMIN_MFA_FRIENDLY_NAME = 'TaiyariBook Admin Authenticator';

/**
 * Starts TOTP factor enrollment with Supabase Auth for Google Authenticator.
 * Idempotently cleans up only the specific stale unverified TOTP factor causing a collision,
 * while strictly preserving all verified factors and unrelated factors.
 */
export async function enrollAdminTotp(
  supabaseClient: SupabaseClient,
  friendlyName: string = DEFAULT_ADMIN_MFA_FRIENDLY_NAME,
  options?: {
    userEmail?: string;
  }
): Promise<{
  data: TotpEnrollmentData | null;
  error: any;
}> {
  try {
    const targetFriendlyName = (friendlyName || DEFAULT_ADMIN_MFA_FRIENDLY_NAME).trim();
    const candidateCollisionNames = new Set<string>([
      targetFriendlyName.toLowerCase(),
      DEFAULT_ADMIN_MFA_FRIENDLY_NAME.toLowerCase(),
    ]);

    if (options?.userEmail) {
      candidateCollisionNames.add(options.userEmail.trim().toLowerCase());
    }

    // 1. Inspect existing MFA factors first
    const factorsRes = await supabaseClient.auth.mfa.listFactors();
    if (factorsRes.error) {
      return { data: null, error: factorsRes.error };
    }

    const allFactors = (factorsRes.data?.all || factorsRes.data?.totp || []) as Array<{
      id: string;
      friendly_name?: string;
      factor_type: string;
      status: 'verified' | 'unverified';
    }>;

    // CASE A: If any verified TOTP factor already exists, DO NOT enroll another and NEVER unenroll it
    const verifiedTotpFactor = allFactors.find(
      (f) => f.factor_type === 'totp' && f.status === 'verified'
    );
    if (verifiedTotpFactor) {
      return {
        data: null,
        error: new Error('A verified TOTP factor is already active for this account. Please verify with your authenticator.'),
      };
    }

    // CASE B: Target ONLY stale unverified TOTP factors that match the collision names
    // (e.g. 'TaiyariBook Admin Authenticator' or user's email from earlier setup attempts).
    // Unrelated factors (e.g. different friendly names or non-TOTP) are strictly preserved.
    const staleUnverifiedFactors = allFactors.filter((f) => {
      if (f.factor_type !== 'totp') return false;
      if (f.status !== 'unverified') return false;
      const factorName = (f.friendly_name || '').trim().toLowerCase();
      return candidateCollisionNames.has(factorName);
    });

    for (const staleFactor of staleUnverifiedFactors) {
      if (staleFactor.id && staleFactor.status === 'unverified' && staleFactor.factor_type === 'totp') {
        const { error: unenrollErr } = await supabaseClient.auth.mfa.unenroll({
          factorId: staleFactor.id,
        });
        if (unenrollErr) {
          console.warn('[Admin MFA] Failed to remove stale unverified TOTP factor:', staleFactor.id, unenrollErr);
        }
      }
    }

    // CASE C: Proceed with clean enrollment using stable friendly name
    const { data, error } = await supabaseClient.auth.mfa.enroll({
      factorType: 'totp',
      issuer: 'TaiyariBook',
      friendlyName: targetFriendlyName,
    });

    if (error || !data) {
      return { data: null, error: error || new Error('Failed to initiate TOTP enrollment') };
    }

    let formattedQrCode = data.totp.qr_code || '';
    if (formattedQrCode && formattedQrCode.startsWith('<svg')) {
      formattedQrCode = `data:image/svg+xml;utf-8,${encodeURIComponent(formattedQrCode)}`;
    }

    return {
      data: {
        factorId: data.id,
        qrCode: formattedQrCode,
        qrCodeSvg: formattedQrCode,
        secret: data.totp.secret,
        uri: data.totp.uri,
      },
      error: null,
    };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Verifies a 6-digit TOTP code against an enrolled factor to activate it and elevate the session to AAL2.
 */
export async function verifyAdminTotpCode(
  supabaseClient: SupabaseClient,
  factorId: string,
  code: string
): Promise<{
  data: any;
  error: any;
}> {
  try {
    const cleanedCode = code.replace(/\s+/g, '').trim();
    if (cleanedCode.length !== 6 || !/^\d{6}$/.test(cleanedCode)) {
      return { data: null, error: new Error('Please enter a valid 6-digit verification code.') };
    }

    const { data, error } = await supabaseClient.auth.mfa.challengeAndVerify({
      factorId,
      code: cleanedCode,
    });

    if (error) {
      return { data: null, error };
    }

    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Unenrolls an existing MFA factor (e.g. for re-enrolling or key rotation).
 */
export async function unenrollAdminTotp(
  supabaseClient: SupabaseClient,
  factorId: string
): Promise<{
  data: any;
  error: any;
}> {
  try {
    const { data, error } = await supabaseClient.auth.mfa.unenroll({
      factorId,
    });
    return { data, error };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Validates and sanitizes internal administrative redirect targets to prevent open redirect vulnerabilities.
 */
export function getSafeAdminRedirect(rawRedirect?: string | null, fallback = '/admin'): string {
  if (!rawRedirect || typeof rawRedirect !== 'string') {
    return fallback;
  }
  const trimmed = rawRedirect.trim();
  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('\\') &&
    !trimmed.toLowerCase().startsWith('/\\') &&
    !trimmed.toLowerCase().includes('javascript:') &&
    !trimmed.toLowerCase().includes('data:')
  ) {
    return trimmed;
  }
  return fallback;
}
