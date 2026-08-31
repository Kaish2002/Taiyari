import React from 'react';
import { Metadata } from 'next';
import AdminPracticeSetsClient from '@/components/admin/AdminPracticeSetsClient';

export const metadata: Metadata = {
  title: 'Manage Practice Sets | Taiyari Admin',
  description: 'Configure topic-wise practice sets and question banks.',
};

export default function AdminPracticeSetsPage() {
  return <AdminPracticeSetsClient />;
}
