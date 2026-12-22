'use client';

import React, { useState, useEffect } from 'react';
import { HelpCircle, CheckCircle2, Clock, Mail, Flag, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { QuestionReportsList } from '@/components/admin/QuestionReportsList';
import { formatDate } from '@/lib/utils/formatters';

export default function AdminSupportClient() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const { data } = await supabase
        .from('support_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (data) setRequests(data);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: 'open' | 'in_progress' | 'resolved') => {
    await supabase.from('support_requests').update({ status }).eq('id', id);
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const deleteRequest = async (id: string) => {
    if (!confirm('Delete this inquiry?')) return;
    await supabase.from('support_requests').delete().eq('id', id);
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="border-b border-slate-100 pb-6">
        <h1 className="text-2xl font-black text-slate-900">Support Inquiries & Question Reports</h1>
        <p className="text-xs text-slate-500">Review student inquiries and verify reported questions.</p>
      </div>

      <QuestionReportsList />

      <h2 id="messages" className="scroll-mt-20 text-lg font-extrabold text-slate-900">Support inquiries</h2>

      {/* List */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">Loading inquiries...</div>
      ) : requests.length > 0 ? (
        <div className="space-y-3">
          {requests.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center space-x-2 text-xs">
                  <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                    r.status === 'resolved'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : r.status === 'in_progress'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {r.status}
                  </span>
                  <span className="text-slate-400 font-bold uppercase">[{r.query_type}]</span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500">{formatDate(r.created_at)}</span>
                </div>

                <h4 className="text-sm font-bold text-slate-900">{r.name} ({r.email})</h4>
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {r.message}
                </p>
              </div>

              {/* Status Actions */}
              <div className="flex items-center space-x-2 shrink-0">
                <select
                  value={r.status}
                  onChange={(e) => updateStatus(r.id, e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>

                <button
                  onClick={() => deleteRequest(r.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-slate-50 rounded-2xl text-xs text-slate-400">
          No support inquiries right now.
        </div>
      )}

    </div>
  );
}
