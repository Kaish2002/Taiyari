import React from 'react';
import { Metadata } from 'next';
import AdminActivityLogClient from '@/components/admin/AdminActivityLogClient';

export const metadata: Metadata = {
  title: 'Admin Activity & Audit Log — TaiyariBook Admin',
  description: 'Track administrative actions, publications, role assignments, and system modifications.',
};

export default function AdminActivityPage() {
  return <AdminActivityLogClient />;
}
