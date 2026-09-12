import type { Metadata } from 'next';
import { AdminMfaVerifyClient } from '@/components/admin/AdminMfaVerifyClient';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Verification — TaiyariBook Admin',
  description: 'Enter your 6-digit Google Authenticator code to access TaiyariBook Administrator Control Center.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminMfaVerifyPage() {
  return <AdminMfaVerifyClient />;
}
