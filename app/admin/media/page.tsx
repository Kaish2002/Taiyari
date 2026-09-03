import React from 'react';
import { Metadata } from 'next';
import { AdminMediaLibraryClient } from '@/components/admin/AdminMediaLibraryClient';

export const metadata: Metadata = {
  title: 'Media Library & Assets — TaiyariBook Admin',
  description: 'Upload and manage images, hero banners, and document assets in Supabase Storage.',
};

export default function AdminMediaPage() {
  return <AdminMediaLibraryClient />;
}
