import React from 'react';
import { Metadata } from 'next';
import AdminSupportClient from '@/components/admin/AdminSupportClient';

export const metadata: Metadata = {
  title: 'Support Requests | Taiyari Admin',
  description: 'Manage user queries, support tickets, and question error reports.',
};

export default function AdminSupportPage() {
  return <AdminSupportClient />;
}
