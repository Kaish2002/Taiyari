'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Shield, 
  Plus, 
  Crown, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  UserCheck, 
  Lock, 
  Sliders, 
  KeyRound,
  ShieldCheck,
  Ban
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { AdminUser, AdminRole } from '@/lib/types';
import { useAuth } from '@/lib/context/AuthContext';
import { logAdminActivity } from '@/lib/admin/rbac';

// Only one Super Admin is permitted (the primary account), so the role itself
// identifies it — no need to ship the primary admin's email to the browser.
const isPrimaryAdmin = (admin: AdminUser) => admin.role_id === 'super_admin';
import { formatDate } from '@/lib/utils/formatters';

export function AdminTeamClient() {
  const { isSuperAdmin, user } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [targetAdmin, setTargetAdmin] = useState<AdminUser | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('admin');
  const [addEmail, setAddEmail] = useState('');
  const [addOtp, setAddOtp] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [adminRes, rolesRes] = await Promise.all([
        supabase
          .from('admin_users')
          .select('*, role:admin_roles(*)')
          .order('created_at', { ascending: true }),
        supabase
          .from('admin_roles')
          .select('*')
          .order('id', { ascending: false }),
      ]);

      if (adminRes.error) throw adminRes.error;
      if (rolesRes.error) throw rolesRes.error;

      setAdmins(adminRes.data || []);
      setRoles(rolesRes.data || []);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to fetch admin accounts', true);
    } finally {
      setLoading(false);
    }
  };

  // Add / Assign new administrative role with Super Admin TOTP verification
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addEmail.trim()) return;

    if (!addOtp.trim() || addOtp.trim().length !== 6) {
      showNotification('Please enter your 6-digit Super Admin authenticator code.', true);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/users/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetEmail: addEmail.trim(),
          roleId: selectedRoleId,
          otpCode: addOtp.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to approve administrator.');
      }

      showNotification(data.message || `Admin access granted to ${addEmail.trim()}!`);
      setIsAddModalOpen(false);
      setAddEmail('');
      setAddOtp('');
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to add administrator', true);
    } finally {
      setSaving(false);
    }
  };

  // Update existing admin's role
  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAdmin) return;

    if (isPrimaryAdmin(targetAdmin)) {
      showNotification('Primary Super Admin account role cannot be modified.', true);
      return;
    }

    if (selectedRoleId === 'super_admin') {
      showNotification('Cannot assign Super Admin role. Only one Main Super Admin is permitted.', true);
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('admin_users')
        .update({ role_id: selectedRoleId, updated_at: new Date().toISOString() })
        .eq('id', targetAdmin.id);

      if (error) throw error;

      await logAdminActivity('admin.role_changed', 'admin_users', targetAdmin.id, { 
        email: targetAdmin.email, 
        newRole: selectedRoleId 
      });

      showNotification(`Updated role for ${targetAdmin.email} to ${selectedRoleId}.`);
      setIsRoleModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to update role', true);
    } finally {
      setSaving(false);
    }
  };

  // Toggle status: Active vs Suspended
  const handleToggleStatus = async (admin: AdminUser) => {
    if (isPrimaryAdmin(admin)) {
      showNotification('Primary Super Admin account cannot be suspended.', true);
      return;
    }

    const nextStatus = admin.status === 'active' ? 'suspended' : 'active';
    try {
      const { error } = await supabase
        .from('admin_users')
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', admin.id);

      if (error) throw error;

      await logAdminActivity(`admin.${nextStatus}`, 'admin_users', admin.id, { email: admin.email });
      showNotification(`Account status set to ${nextStatus}.`);
      setAdmins((prev) => prev.map((a) => a.id === admin.id ? { ...a, status: nextStatus } : a));
    } catch (err: any) {
      showNotification(err.message || 'Failed to toggle status', true);
    }
  };

  // Reset an administrator's 2FA authenticator (e.g. lost phone)
  const handleResetMfa = async (admin: AdminUser) => {
    if (!confirm(`Reset two-factor authentication for ${admin.email}? They will have to set up their authenticator again at next sign-in.`)) return;
    try {
      const res = await fetch('/api/admin/mfa/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: admin.user_id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to reset 2FA');
      showNotification(`2FA reset for ${admin.email}.`);
    } catch (err: any) {
      showNotification(err.message || 'Failed to reset 2FA', true);
    }
  };

  // Revoke Administrative Access
  const handleRevoke = async (admin: AdminUser) => {
    if (isPrimaryAdmin(admin)) {
      showNotification('Primary Super Admin access cannot be revoked.', true);
      return;
    }

    if (!confirm(`Are you sure you want to revoke administrative access for ${admin.email}?`)) return;

    try {
      const { error } = await supabase.from('admin_users').delete().eq('id', admin.id);
      if (error) throw error;

      // Downgrade profile role to 'user'
      await supabase.from('profiles').update({ role: 'user' }).eq('id', admin.user_id);

      await logAdminActivity('admin.revoked', 'admin_users', admin.id, { email: admin.email });
      showNotification(`Administrative access revoked for ${admin.email}.`);
      setAdmins((prev) => prev.filter((a) => a.id !== admin.id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to revoke admin access', true);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Shield className="w-6 h-6 text-purple-600" />
            <span>Admin & Moderator Team Management</span>
          </h1>
          <p className="text-xs text-slate-500">
            Explicitly manage platform administrative users, assign Super Admin, Admin, and Moderator roles, and control access permissions.
          </p>
        </div>

        {isSuperAdmin && (
          <button
            onClick={() => {
              setSelectedRoleId('admin');
              setAddEmail('');
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 flex items-center space-x-1.5 transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Admin / Moderator</span>
          </button>
        )}
      </div>

      {/* Team Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading administrative team...</div>
        ) : admins.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black">
                <tr>
                  <th className="py-3.5 px-4">Admin Account</th>
                  <th className="py-3 px-3">Assigned Role</th>
                  <th className="py-3 px-3">Role Capabilities</th>
                  <th className="py-3 px-3">Account Status</th>
                  <th className="py-3 px-3">Created</th>
                  {isSuperAdmin && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {admins.map((admin) => {
                  const isPrimary = isPrimaryAdmin(admin);
                  const isRoleSuper = admin.role_id === 'super_admin';
                  const isRoleMod = admin.role_id === 'moderator';

                  return (
                    <tr key={admin.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 border ${
                            isPrimary || isRoleSuper
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : isRoleMod
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                            {isPrimary ? <Crown className="w-4 h-4 text-purple-600" /> : 'A'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 flex items-center space-x-1.5 truncate">
                              <span>{admin.email}</span>
                              {isPrimary && (
                                <span className="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 text-[9px] font-black uppercase">
                                  Primary
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              ID: {admin.user_id.substring(0, 8)}...
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                          isRoleSuper
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : isRoleMod
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}>
                          {admin.role?.name || admin.role_id}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-[11px] text-slate-500 max-w-xs truncate">
                        {isRoleSuper
                          ? 'Full Unrestricted Access'
                          : isRoleMod
                          ? 'Content, Questions & Live Forms Moderation'
                          : 'Full Platform Operations & CMS Management'}
                      </td>

                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          admin.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}>
                          {admin.status}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-[11px] text-slate-500">
                        {formatDate(admin.created_at)}
                      </td>

                      {isSuperAdmin && (
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          {!isPrimary ? (
                            <>
                              <button
                                onClick={() => {
                                  setTargetAdmin(admin);
                                  setSelectedRoleId(admin.role_id);
                                  setIsRoleModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                                title="Change Role"
                              >
                                Change Role
                              </button>

                              <button
                                onClick={() => handleToggleStatus(admin)}
                                className={`px-2.5 py-1 rounded-lg font-bold text-xs ${
                                  admin.status === 'active'
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                                }`}
                                title={admin.status === 'active' ? 'Suspend Admin' : 'Activate Admin'}
                              >
                                {admin.status === 'active' ? 'Suspend' : 'Activate'}
                              </button>

                              <button
                                onClick={() => handleResetMfa(admin)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                                title="Reset two-factor authentication"
                              >
                                Reset 2FA
                              </button>

                              <button
                                onClick={() => handleRevoke(admin)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                title="Revoke Administrative Access"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] font-bold text-slate-400 italic">Root Owner</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-xs text-slate-400">No admin accounts configured.</div>
        )}
      </div>

      {/* ADD ADMIN MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-base font-black text-slate-900">Add Administrator / Moderator</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAdmin} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block text-slate-700 mb-1 font-bold">User Email Address *</label>
                <input
                  type="email"
                  required
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="e.g. staff@taiyaribook.com"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  The user must already have a registered account on TaiyariBook.
                </p>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Assign Role</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  {roles.filter((r) => r.id !== 'super_admin').map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Super Admin OTP Verification Field */}
              <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 space-y-2.5">
                <div className="flex items-center space-x-2 text-purple-900 font-bold">
                  <KeyRound className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Confirm with Super Admin Authenticator *</span>
                </div>
                <p className="text-[11px] text-purple-700 leading-relaxed">
                  Enter the current 6-digit code from your authenticator app to authorize adding this administrator.
                </p>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  value={addOtp}
                  onChange={(e) => setAddOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full p-2.5 rounded-xl border border-purple-200 bg-white font-mono font-black text-center text-lg tracking-widest text-slate-900 placeholder:text-slate-300 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setAddOtp('');
                  }}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || addOtp.length !== 6}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold shadow-md shadow-purple-500/20 flex items-center space-x-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{saving ? 'Verifying & Approving...' : 'Approve Admin'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE ROLE MODAL */}
      {isRoleModalOpen && targetAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-base font-black text-slate-900">Change Admin Role</h2>
              <button onClick={() => setIsRoleModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateRole} className="space-y-4 text-xs font-semibold text-slate-700">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400">Target User</span>
                <div className="font-bold text-slate-900">{targetAdmin.email}</div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Select New Role</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  {roles.filter((r) => r.id !== 'super_admin').map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-md shadow-purple-500/20"
                >
                  {saving ? 'Updating...' : 'Update Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminTeamClient;
