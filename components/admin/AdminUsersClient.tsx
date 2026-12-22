'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Flame, 
  Calendar, 
  BookOpen, 
  Target, 
  CheckCircle2, 
  X, 
  Eye, 
  ShieldAlert, 
  Clock, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { UserProfile, Exam } from '@/lib/types';
import { formatDate } from '@/lib/utils/formatters';
import { resolveTargetExamDisplayNames } from '@/lib/utils/personalization';

export function AdminUsersClient() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [examFilter, setExamFilter] = useState('all');
  const [onboardingFilter, setOnboardingFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Selected Profile for Detail Drawer
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    // Load taxonomy once for clean exam name resolution and filtering
    supabase
      .from('exams')
      .select('id, name, slug, short_code')
      .then(({ data }) => {
        if (data) setExams(data as any);
      });
  }, []);

  useEffect(() => {
    loadUsers();
  }, [searchQuery, examFilter, onboardingFilter, page]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        // Exclude system admins from student user view to maintain clean separation
        .eq('role', 'user')
        .eq('is_guest', false)
        .order('created_at', { ascending: false });

      if (searchQuery.trim()) {
        query = query.or(`name.ilike.%${searchQuery.trim()}%,email.ilike.%${searchQuery.trim()}%`);
      }

      if (onboardingFilter === 'completed') {
        query = query.eq('onboarding_completed', true);
      } else if (onboardingFilter === 'pending') {
        query = query.eq('onboarding_completed', false);
      }

      if (examFilter === 'UPSC') {
        query = query.or(
          'target_exams.cs.{"22222222-2222-2222-2222-222222222214"},target_exams.cs.{"UPSC"},target_exams.cs.{"UPSC CSE"},target_exams.cs.{"UPSC Civil Services (CSE) 2026"}'
        );
      } else if (examFilter === 'SSC') {
        query = query.or(
          'target_exams.cs.{"22222222-2222-2222-2222-222222222201"},target_exams.cs.{"SSC"},target_exams.cs.{"SSC CGL"}'
        );
      } else if (examFilter === 'NEET') {
        query = query.or(
          'target_exams.cs.{"22222222-2222-2222-2222-222222222212"},target_exams.cs.{"NEET"},target_exams.cs.{"NEET UG"},target_exams.cs.{"NEET UG 2026"}'
        );
      } else if (examFilter !== 'all') {
        query = query.contains('target_exams', [examFilter]);
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const { data, count, error } = await query.range(from, to);

      if (error) throw error;
      setUsers(data || []);
      setTotalCount(count || 0);
    } catch (err) {
      console.error('Error fetching student users:', err);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-600" />
            <span>Student & Aspirant Accounts</span>
          </h1>
          <p className="text-xs text-slate-500">
            Monitor registered aspirants, inspect target exam preferences, preparation levels, and active streaks.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">
            Total Aspirants: <strong>{totalCount}</strong>
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
          />
        </div>

        {/* Onboarding Status */}
        <div>
          <select
            value={onboardingFilter}
            onChange={(e) => {
              setOnboardingFilter(e.target.value as any);
              setPage(1);
            }}
            className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
          >
            <option value="all">All Onboarding States</option>
            <option value="completed">Onboarding Completed</option>
            <option value="pending">Pending Onboarding</option>
          </select>
        </div>

        {/* Target Exam Filter */}
        <div>
          <select
            value={examFilter}
            onChange={(e) => {
              setExamFilter(e.target.value);
              setPage(1);
            }}
            className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
          >
            <option value="all">All Target Exams</option>
            <option value="UPSC">UPSC</option>
            <option value="SSC">SSC</option>
            <option value="NEET">NEET</option>
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading student accounts...</div>
        ) : users.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3 px-3">Target Exams</th>
                  <th className="py-3 px-3">Preparation Level</th>
                  <th className="py-3 px-3">Streak</th>
                  <th className="py-3 px-3">Onboarding</th>
                  <th className="py-3 px-3">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-brand-50 text-brand-600 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
                          {u.avatar_url ? (
                            <img src={u.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            (u.name || u.email || 'S').charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{u.name || 'Anonymous Student'}</div>
                          <div className="text-[11px] text-slate-400 truncate">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {u.target_exams && u.target_exams.length > 0 ? (
                          resolveTargetExamDisplayNames(u.target_exams, exams).length > 0 ? (
                            resolveTargetExamDisplayNames(u.target_exams, exams).map((ex) => (
                              <span key={ex} className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-extrabold">
                                {ex}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 text-[11px]">Unresolved</span>
                          )
                        ) : (
                          <span className="text-slate-400 text-[11px]">None selected</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span className="capitalize font-semibold text-slate-800">
                        {u.preparation_level || 'Beginner'}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-black border border-amber-200">
                        <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>{u.streak_count || 0}d</span>
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.onboarding_completed
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {u.onboarding_completed ? 'Completed' : 'Pending'}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-[11px] text-slate-500">
                      {formatDate(u.created_at)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedUser(u)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-600 font-bold text-xs transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-xs text-slate-400">No student users found matching filters.</div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, totalCount)} of {totalCount}
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-bold text-slate-800">Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Inspection Drawer */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full p-6 shadow-2xl overflow-y-auto space-y-6 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">Student Profile</h2>
              <button onClick={() => setSelectedUser(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center space-x-3.5">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 font-black text-xl flex items-center justify-center border border-slate-200 overflow-hidden">
                {selectedUser.avatar_url ? (
                  <img src={selectedUser.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  (selectedUser.name || selectedUser.email || 'S').charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">{selectedUser.name || 'Anonymous Aspirant'}</h3>
                <p className="text-xs text-slate-400">{selectedUser.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                  User ID: {selectedUser.id.substring(0, 8)}...
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[10px] font-black uppercase text-slate-400">Preparation Overview</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Streak:</span>
                  <strong className="text-amber-700 font-bold">{selectedUser.streak_count} Days</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Longest Streak:</span>
                  <strong className="text-slate-900">{selectedUser.longest_streak || selectedUser.streak_count} Days</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Preparation Level:</span>
                  <strong className="text-slate-900 capitalize">{selectedUser.preparation_level}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Preferred Language:</span>
                  <strong className="text-slate-900 uppercase">{selectedUser.preferred_language}</strong>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[10px] font-black uppercase text-slate-400">Target Examinations</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedUser.target_exams && selectedUser.target_exams.length > 0 ? (
                    resolveTargetExamDisplayNames(selectedUser.target_exams, exams).length > 0 ? (
                      resolveTargetExamDisplayNames(selectedUser.target_exams, exams).map((ex) => (
                        <span key={ex} className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-800 text-xs font-bold">
                          {ex}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">No resolved exams.</span>
                    )
                  ) : (
                    <span className="text-slate-400">No exams selected.</span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[10px] font-black uppercase text-slate-400">Account Timestamps</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Registered On:</span>
                  <span className="text-slate-900 font-medium">{formatDate(selectedUser.created_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Last Active Date:</span>
                  <span className="text-slate-900 font-medium">{selectedUser.last_active_date || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t">
              <button
                onClick={() => setSelectedUser(null)}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminUsersClient;
