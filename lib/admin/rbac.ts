import { supabase } from '@/lib/supabase/client';
import { AdminPermissionId, AdminRoleId, AdminUser } from '@/lib/types';

// NOTE: this module is bundled into the browser. The primary super admin's
// email lives in a server-only module under lib/admin and must
// never be referenced from here.

export interface AdminContextState {
  adminUser: AdminUser | null;
  roleId: AdminRoleId | null;
  permissions: AdminPermissionId[];
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isModerator: boolean;
  can: (permission: AdminPermissionId) => boolean;
}

/**
 * Checks whether an account has super admin privileges
 */
export function isSuperAdmin(_email?: string | null, roleId?: string | null): boolean {
  return roleId === 'super_admin';
}

/**
 * Checks if a specific permission is granted given the role or permission set
 */
export function hasPermission(
  permissions: AdminPermissionId[],
  reqPermission: AdminPermissionId,
  isSuper = false
): boolean {
  if (isSuper) return true;
  return permissions.includes(reqPermission);
}

/**
 * Fetches admin record and effective permissions for a user from Supabase
 */
export async function getAdminAccess(userId: string, email?: string | null): Promise<{
  adminUser: AdminUser | null;
  permissions: AdminPermissionId[];
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isModerator: boolean;
}> {
  try {
    // Check if userId is a valid UUID
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let targetProfileId: string | null = UUID_REGEX.test(userId) ? userId : null;

    if (!targetProfileId && userId) {
      // If a Clerk ID (user_...) was passed, resolve to profiles.id UUID first
      const { data: matchedProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('clerk_user_id', userId)
        .maybeSingle();

      if (matchedProfile?.id && UUID_REGEX.test(matchedProfile.id)) {
        targetProfileId = matchedProfile.id;
      }
    }

    // 1. Fetch record from admin_users using UUID
    let adminData: any = null;
    if (targetProfileId) {
      const { data, error: adminErr } = await supabase
        .from('admin_users')
        .select('*, role:admin_roles(*)')
        .eq('user_id', targetProfileId)
        .maybeSingle();
      adminData = data;
    }

    if (adminData && adminData.status === 'active') {
      const isSuper = adminData.role_id === 'super_admin';

      // Fetch permissions for this role
      const { data: permData } = await supabase
        .from('admin_role_permissions')
        .select('permission_id')
        .eq('role_id', adminData.role_id);

      const perms = (permData || []).map((p: any) => p.permission_id as AdminPermissionId);

      return {
        adminUser: adminData as AdminUser,
        permissions: perms,
        isSuperAdmin: isSuper,
        isAdmin: isSuper || adminData.role_id === 'admin',
        isModerator: adminData.role_id === 'moderator',
      };
    }

    // 2. Primary Super Admin bootstrap fallback (no admin_users row yet).
    // The email check happens inside the database (is_super_admin), so the
    // primary admin's email never has to be shipped to the browser.
    let isEmailSuper = false;
    if (targetProfileId && email) {
      const { data: superFlag } = await supabase.rpc('is_super_admin', { check_user_id: targetProfileId });
      isEmailSuper = superFlag === true;
    }
    if (isEmailSuper) {
      const { data: allPerms } = await supabase
        .from('admin_role_permissions')
        .select('permission_id')
        .eq('role_id', 'super_admin');

      const perms = (allPerms || []).map((p: any) => p.permission_id as AdminPermissionId);

      return {
        adminUser: null,
        permissions: perms,
        isSuperAdmin: true,
        isAdmin: true,
        isModerator: false,
      };
    }

    return {
      adminUser: null,
      permissions: [],
      isSuperAdmin: false,
      isAdmin: false,
      isModerator: false,
    };
  } catch (err) {
    console.error('Error fetching admin access:', err);
    return {
      adminUser: null,
      permissions: [],
      isSuperAdmin: false,
      isAdmin: false,
      isModerator: false,
    };
  }
}

/**
 * Records an entry in admin_activity_logs via Supabase RPC or direct insert
 */
export async function logAdminActivity(
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata: Record<string, any> = {}
): Promise<void> {
  try {
    // Works for Clerk (token sent by the browser client) and legacy Supabase sessions;
    // the RPC itself rejects non-admin callers.
    const { error } = await supabase.rpc('log_admin_activity', {
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId || null,
      p_metadata: metadata,
    });
    if (error) console.warn('Failed to log admin activity:', error.message);
  } catch (err) {
    // Non-blocking logger
    console.warn('Failed to log admin activity:', err);
  }
}
