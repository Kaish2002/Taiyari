import React from 'react';
import { Metadata } from 'next';
import AdminRolesClient from '@/components/admin/AdminRolesClient';

export const metadata: Metadata = {
  title: 'Roles & Permissions Matrix — TaiyariBook Admin',
  description: 'View administrative roles and granular capability assignments.',
};

export default function AdminRolesPage() {
  return <AdminRolesClient />;
}
