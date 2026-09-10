import React from 'react';
import { Metadata } from 'next';
import { ExamContentHubClient } from '@/components/admin/ExamContentHubClient';

export const metadata: Metadata = {
  title: 'Exam Content Hub — TaiyariBook Admin',
  description: 'Unified content architecture across Question Bank, Mock Tests, Practice Sets, and PYQs for each exam.',
};

export default function ExamContentHubPage() {
  return <ExamContentHubClient />;
}
