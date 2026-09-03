'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Lock, 
  ShieldCheck, 
  Check, 
  X, 
  Layers, 
  Crown, 
  Info,
  ChevronRight
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { AdminRole, AdminPermission } from '@/lib/types';

export function AdminRolesClient() {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rRes, pRes, rpRes] = await Promise.all([
        supabase.from('admin_roles').select('*').order('created_at', { ascending: true }),
        supabase.from('admin_permissions').select('*').order('module', { ascending: true }),
        supabase.from('admin_role_permissions').select('*'),
      ]);

      if (rRes.data) setRoles(rRes.data);
      if (pRes.data) setPermissions(pRes.data);

      if (rpRes.data) {
        const mapping: Record<string, string[]> = {};
        rpRes.data.forEach((row: any) => {
          if (!mapping[row.role_id]) mapping[row.role_id] = [];
          mapping[row.role_id].push(row.permission_id);
        });
        setRolePermissions(mapping);
      }
    } catch (err) {
      console.error('Error fetching roles and permissions:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Lock className="w-6 h-6 text-purple-600" />
            <span>Roles & Granular Permissions Matrix</span>
          </h1>
          <p className="text-xs text-slate-500">
            Transparent role-based capabilities matrix controlling access across all TaiyariBook modules.
          </p>
        </div>

        <Link
          href="/admin/access/admins"
          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
        >
          <span>Manage Team Accounts</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Super Admin Ownership Banner */}
      <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200/80 flex items-start space-x-3 text-xs text-purple-900">
        <Crown className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold">Root Super Administrator Policy</div>
          <p className="text-purple-700 text-[11px]">
            The primary Super Admin (<code className="font-mono bg-purple-100 px-1 py-0.5 rounded text-purple-900 font-bold">kaishmd2002@gmail.com</code>) maintains unrestricted database-backed capabilities across all platform resources, database triggers, and security functions.
          </p>
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading permissions matrix...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-black">
                <tr>
                  <th className="py-4 px-4 w-1/3">Permission & Module</th>
                  {roles.map((r) => (
                    <th key={r.id} className="py-4 px-4 text-center">
                      <div className="font-black text-slate-900 text-xs">{r.name}</div>
                      <div className="text-[10px] font-mono text-slate-400 lowercase">{r.id}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {permissions.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-400">{p.description}</div>
                      <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 text-[9px] font-mono uppercase">
                        {p.module}
                      </span>
                    </td>

                    {roles.map((r) => {
                      const hasPerm =
                        r.id === 'super_admin' ||
                        (rolePermissions[r.id] && rolePermissions[r.id].includes(p.id));

                      return (
                        <td key={r.id} className="py-3 px-4 text-center">
                          {hasPerm ? (
                            <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 inline-flex items-center justify-center border border-emerald-200 mx-auto">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          ) : (
                            <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-300 inline-flex items-center justify-center mx-auto">
                              <X className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

export default AdminRolesClient;
