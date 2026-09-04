import React, { Suspense } from 'react';
import { Metadata } from 'next';
import AdminMockTestsClient from '@/components/admin/AdminMockTestsClient';

export const metadata: Metadata = {
  title: 'Manage Mock Tests | Taiyari Admin',
  description: 'Create and configure mock tests, sections, duration, and question mappings.',
};

export default function AdminMockTestsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400 text-xs">Loading Mock Tests...</div>}>
      <AdminMockTestsClient />
    </Suspense>
  );
}
