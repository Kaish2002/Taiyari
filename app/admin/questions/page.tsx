import React, { Suspense } from 'react';
import { Metadata } from 'next';
import AdminQuestionsClient from '@/components/admin/AdminQuestionsClient';

export const metadata: Metadata = {
  title: 'Manage Question Bank | Taiyari Admin',
  description: 'Create, edit, import, and organize questions across subjects and topics.',
};

export default function AdminQuestionsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400 text-xs">Loading Question Bank...</div>}>
      <AdminQuestionsClient />
    </Suspense>
  );
}
