import React from 'react';
import { Metadata } from 'next';
import { AdminReviewQueueClient } from '@/components/admin/AdminReviewQueueClient';

export const metadata: Metadata = {
  title: 'Content Review Queue — TaiyariBook Admin',
  description: 'Manage content submissions, review feedback, editorial approvals, and publishing.',
};

export default function AdminReviewQueuePage() {
  return <AdminReviewQueueClient />;
}
