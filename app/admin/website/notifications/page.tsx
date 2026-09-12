import React from 'react';
import { Metadata } from 'next';
import AdminLiveNotificationsClient from '@/components/admin/AdminLiveNotificationsClient';

export const metadata: Metadata = {
  title: 'Live Notification Strip CMS — TaiyariBook Admin',
  description: 'Manage homepage breaking notifications, announcement strip, badge styling, and date scheduling.',
};

export default function AdminLiveNotificationsPage() {
  return <AdminLiveNotificationsClient />;
}
