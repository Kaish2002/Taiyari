import { supabase } from '@/lib/supabase/client';
import { AdminPermissionId, AdminRoleId, AdminUser } from '@/lib/types';

export const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';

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
export function isSuperAdmin(email?: string | null, roleId?: string | null): boolean {
  if (email && email.trim().toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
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
    const isEmailSuper = email ? email.trim().toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase() : false;

    // 1. Fetch record from admin_users
    const { data: adminData, error: adminErr } = await supabase
      .from('admin_users')
      .select('*, role:admin_roles(*)')
      .eq('user_id', userId)
      .maybeSingle();

    if (adminData && adminData.status === 'active') {
      const isSuper = isEmailSuper || adminData.role_id === 'super_admin';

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

    // 2. Fallback check on profiles.role for backward compatibility
    const { data: profData } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (profData?.role === 'admin' || isEmailSuper) {
      // Grant standard admin permissions for legacy admin profile
      const { data: allPerms } = await supabase
        .from('admin_role_permissions')
        .select('permission_id')
        .eq('role_id', isEmailSuper ? 'super_admin' : 'admin');

      const perms = (allPerms || []).map((p: any) => p.permission_id as AdminPermissionId);

      return {
        adminUser: null,
        permissions: perms,
        isSuperAdmin: isEmailSuper,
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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.rpc('log_admin_activity', {
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId || null,
      p_metadata: metadata,
    });
  } catch (err) {
    // Non-blocking logger
    console.warn('Failed to log admin activity:', err);
  }
}
