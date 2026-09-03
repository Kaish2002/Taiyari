import React from 'react';
import { Metadata } from 'next';
import AdminUsersClient from '@/components/admin/AdminUsersClient';

export const metadata: Metadata = {
  title: 'Student Accounts & Aspirant Profiles — TaiyariBook Admin',
  description: 'Manage registered student accounts, target exams, and active preparation streaks.',
};

export default function AdminUsersPage() {
  return <AdminUsersClient />;
}
