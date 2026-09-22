import React from 'react';
import { Metadata } from 'next';
import { CreateExamGuideClient } from '@/components/admin/exam-guides/CreateExamGuideClient';

export const metadata: Metadata = {
  title: 'Create Exam Intelligence Guide | Taiyari Admin',
  description: 'Generate a new canonical exam intelligence guide with custom metadata and sections.',
};

export default function CreateExamGuidePage() {
  return <CreateExamGuideClient />;
}
