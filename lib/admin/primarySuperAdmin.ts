/**
 * Primary Super Admin identity — SERVER ONLY.
 *
 * Never import this module from a 'use client' component or from any module
 * that ends up in the browser bundle (e.g. lib/admin/rbac.ts): the email
 * would be shipped to every visitor. Client code should rely on the
 * server-resolved `isSuperAdmin` flag / `role_id === 'super_admin'` instead.
 *
 * Configure with PRIMARY_SUPER_ADMIN_EMAIL (or legacy ADMIN_EMAIL). The
 * fallback mirrors the database-side bootstrap in the SQL migrations.
 */
export const PRIMARY_SUPER_ADMIN_EMAIL = (
  process.env.PRIMARY_SUPER_ADMIN_EMAIL ||
  process.env.ADMIN_EMAIL ||
  'kaishmd2002@gmail.com'
).toLowerCase().trim();

export function isPrimarySuperAdminEmail(email?: string | null): boolean {
  return Boolean(email) && String(email).trim().toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL;
}
