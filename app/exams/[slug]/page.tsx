'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { ExamHubContainer } from '@/components/exam/ExamHubContainer';

export default function DynamicExamPage() {
  const params = useParams();
  const slug = (params?.slug as string) || '';

  return <ExamHubContainer slug={slug} />;
}
