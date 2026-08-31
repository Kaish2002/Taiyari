import React from 'react';
import { Metadata } from 'next';
import AdminLiveFormsClient from '@/components/admin/AdminLiveFormsClient';

export const metadata: Metadata = {
  title: 'Manage Live Forms | Taiyari Admin',
  description: 'Manage job notifications, application dates, eligibility, and links.',
};

export default function AdminLiveFormsPage() {
  return <AdminLiveFormsClient />;
}
