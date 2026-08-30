import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Exam Scorecard & Performance Analysis — TaiyariBook',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MockTestResultLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
