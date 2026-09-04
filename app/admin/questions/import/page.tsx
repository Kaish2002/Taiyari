'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Subject, Topic, Exam } from '@/lib/types';
import { UniversalQuestionImporter } from '@/components/admin/UniversalQuestionImporter';
import { Loader2 } from 'lucide-react';

export default function BulkImportPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const [sRes, tRes, eRes] = await Promise.all([
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
      ]);
      if (sRes.data) setSubjects(sRes.data);
      if (tRes.data) setTopics(tRes.data);
      if (eRes.data) setExams(eRes.data);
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
      onClose={() => router.push('/admin/questions')}
      onSuccess={() => router.push('/admin/questions')}
      subjects={subjects}
      topics={topics}
      exams={exams}
    />
  );
}
