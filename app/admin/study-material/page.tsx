import React from 'react';
import { Metadata } from 'next';
import AdminStudyMaterialClient from '@/components/admin/AdminStudyMaterialClient';

export const metadata: Metadata = {
  title: 'Manage Study Material | Taiyari Admin',
  description: 'Upload and manage PDFs, notes, formula sheets, and study material.',
};

export default function AdminStudyMaterialPage() {
  return <AdminStudyMaterialClient />;
}
