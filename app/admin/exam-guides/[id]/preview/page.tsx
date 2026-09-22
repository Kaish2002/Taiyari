import React from 'react';
import { Metadata } from 'next';
import { PreviewExamGuideClient } from '@/components/admin/exam-guides/PreviewExamGuideClient';

export const metadata: Metadata = {
  title: 'Preview Exam Intelligence Guide | Taiyari Admin',
  description: 'High-fidelity preview and PDF compilation interface.',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PreviewExamGuidePage({ params }: PageProps) {
  const resolvedParams = await params;
  return <PreviewExamGuideClient guideId={resolvedParams.id} />;
}
