import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminPyqPapersClient } from '@/components/admin/AdminPyqPapersClient';

export const metadata: Metadata = { title: 'PYQ papers | Taiyari Admin' };

export default function AdminPyqPapersPage() {
  return (
    <Suspense fallback={<p className="py-10 text-sm text-slate-600">Loading PYQ papers...</p>}>
      <AdminPyqPapersClient />
    </Suspense>
  );
}
