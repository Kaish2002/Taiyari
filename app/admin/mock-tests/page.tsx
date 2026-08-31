import React from 'react';
import { Metadata } from 'next';
import AdminMockTestsClient from '@/components/admin/AdminMockTestsClient';

export const metadata: Metadata = {
  title: 'Manage Mock Tests | Taiyari Admin',
  description: 'Create and configure mock tests, sections, duration, and question mappings.',
};

export default function AdminMockTestsPage() {
  return <AdminMockTestsClient />;
}
