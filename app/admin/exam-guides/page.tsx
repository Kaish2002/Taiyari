import React from 'react';
import { Metadata } from 'next';
import { AdminExamGuidesClient } from '@/components/admin/exam-guides/AdminExamGuidesClient';

export const metadata: Metadata = {
  title: 'Exam Intelligence Guides | Taiyari Admin',
  description: 'Create, analyse, publish and manage complete exam intelligence guides.',
};

export default function AdminExamGuidesPage() {
  return <AdminExamGuidesClient />;
}
