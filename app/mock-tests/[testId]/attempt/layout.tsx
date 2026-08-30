import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Live CBT Exam Attempt — TaiyariBook',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MockTestAttemptLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
