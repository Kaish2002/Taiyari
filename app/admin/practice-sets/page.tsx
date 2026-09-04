import React, { Suspense } from 'react';
import { Metadata } from 'next';
import AdminPracticeSetsClient from '@/components/admin/AdminPracticeSetsClient';

export const metadata: Metadata = {
  title: 'Manage Practice Sets | Taiyari Admin',
  description: 'Configure topic-wise practice sets and question banks.',
};

export default function AdminPracticeSetsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400 text-xs">Loading Practice Sets...</div>}>
      <AdminPracticeSetsClient />
    </Suspense>
  );
}
