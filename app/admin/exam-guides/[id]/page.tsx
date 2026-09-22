import React from 'react';
import { Metadata } from 'next';
import { EditExamGuideClient } from '@/components/admin/exam-guides/EditExamGuideClient';

export const metadata: Metadata = {
  title: 'Edit Exam Intelligence Guide | Taiyari Admin',
  description: 'Modify guide configuration, metadata and sections.',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditExamGuidePage({ params }: PageProps) {
  const resolvedParams = await params;
  return <EditExamGuideClient guideId={resolvedParams.id} />;
}
