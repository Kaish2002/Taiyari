import React from 'react';
import { Metadata } from 'next';
import AdminHeroManagerClient from '@/components/admin/AdminHeroManagerClient';

export const metadata: Metadata = {
  title: 'Home Page Hero Section CMS — TaiyariBook Admin',
  description: 'Manage homepage hero slides, cards, CTAs, and banners.',
};

export default function AdminHeroPage() {
  return <AdminHeroManagerClient />;
}
