'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Subject, Topic, Exam } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

const UniversalQuestionImporter = dynamic(
  () => import('@/components/admin/UniversalQuestionImporter').then((m) => m.UniversalQuestionImporter),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading Universal Question Importer...</p>
      </div>
    ),
  }
);

export default function BulkImportPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [link, setLink] = useState<{ examId?: string; type?: string; paper?: { id: string; title: string; year: number | null; shift: string | null } }>({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paperId = params.get('paper');
    async function loadData() {
      const [sRes, tRes, eRes, pRes] = await Promise.all([
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
        // Questions for a paper that is already there
        paperId ? supabase.from('pyq_papers').select('id, title, year, shift').eq('id', paperId).maybeSingle() : null,
      ]);
      setLink({ examId: params.get('examId') || undefined, type: params.get('type') || undefined, paper: pRes?.data || undefined });
      if (sRes.data) setSubjects(sRes.data);
      if (tRes.data) setTopics(tRes.data);
      if (eRes.data) setExams(launchedExamsOnly(eRes.data));
      setLoading(false);
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <UniversalQuestionImporter
      isOpen={true}
      isModal={false}
      onClose={() => router.push('/admin/questions')}
      onSuccess={() => router.push(link.paper ? `/admin/questions?paper=${link.paper.id}` : '/admin/questions')}
      subjects={subjects}
      topics={topics}
      exams={exams}
      defaultExamId={link.examId}
      targetPaper={link.paper}
      defaultTarget={link.type === 'pyq' ? 'pyq' : 'bank'}
    />
  );
}
