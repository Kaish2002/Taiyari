import React from 'react';
import { Metadata } from 'next';
import AdminTeamClient from '@/components/admin/AdminTeamClient';

export const metadata: Metadata = {
  title: 'Admin & Moderator Management — TaiyariBook Admin',
  description: 'Manage administrative roles, Super Admin accounts, and team permissions.',
};

export default function AdminTeamPage() {
  return <AdminTeamClient />;
}
