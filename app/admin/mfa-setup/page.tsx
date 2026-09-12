import type { Metadata } from 'next';
import { AdminMfaSetupClient } from '@/components/admin/AdminMfaSetupClient';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Setup — TaiyariBook Admin',
  description: 'Set up mandatory Google Authenticator TOTP multi-factor authentication for TaiyariBook administrators.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminMfaSetupPage() {
  return <AdminMfaSetupClient />;
}
