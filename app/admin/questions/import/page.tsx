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
  const [link, setLink] = useState<{ examId?: string; type?: string }>({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setLink({ examId: params.get('examId') || undefined, type: params.get('type') || undefined });
    async function loadData() {
      const [sRes, tRes, eRes] = await Promise.all([
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
      ]);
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
      onSuccess={() => router.push('/admin/questions')}
      subjects={subjects}
      topics={topics}
      exams={exams}
      defaultExamId={link.examId}
      defaultTarget={link.type === 'pyq' ? 'pyq' : 'bank'}
    />
  );
}
