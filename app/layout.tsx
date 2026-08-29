import type { Metadata } from 'next';
import './globals.css';
import 'katex/dist/katex.min.css';
import { AuthProvider } from '@/lib/context/AuthContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { MobileNav } from '@/components/layout/MobileNav';

export const metadata: Metadata = {
  title: 'TaiyariBook — Prepare Smart. Practice More. Succeed.',
  description: 'Practice Previous Year Questions (PYQs), attempt realistic online mock tests with detailed rule-based analytics, and stay ahead with daily current affairs.',
  keywords: 'SSC CGL, IBPS PO, RRB NTPC, Mock Tests, PYQs, Current Affairs, Competitive Exam Preparation India',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 selection:bg-brand-500 selection:text-white">
        <AuthProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-brand-600 focus:text-white focus:font-bold focus:rounded-xl focus:shadow-lg focus:outline-none"
          >
            Skip to main content
          </a>
          <Header />
          <main id="main-content" className="flex-1 w-full pb-16 lg:pb-0">
            {children}
          </main>
          <Footer />
          <MobileNav />
        </AuthProvider>
      </body>
    </html>
  );
}
