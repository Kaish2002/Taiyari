import React from 'react';
import { Metadata } from 'next';
import AdminWebsiteSettingsClient from '@/components/admin/AdminWebsiteSettingsClient';

export const metadata: Metadata = {
  title: 'Website Customization & Global Settings — TaiyariBook Admin',
  description: 'Manage website branding, SEO settings, and official community links.',
};

export default function AdminSettingsPage() {
  return <AdminWebsiteSettingsClient />;
}
