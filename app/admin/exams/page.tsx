import React from 'react';
import { Metadata } from 'next';
import AdminExamsClient from '@/components/admin/AdminExamsClient';

export const metadata: Metadata = {
  title: 'Manage Exams | Taiyari Admin',
  description: 'Manage competitive exams, categories, syllabi, and patterns on Taiyari.',
};

export default function AdminExamsPage() {
  return <AdminExamsClient />;
}
