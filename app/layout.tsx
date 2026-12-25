import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import 'katex/dist/katex.min.css';
import { AuthProvider } from '@/lib/context/AuthContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { MobileNav } from '@/components/layout/MobileNav';
import { GlobalCommandPalette } from '@/components/layout/GlobalCommandPalette';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { GuestClaim } from '@/components/guest/GuestClaim';
import { QuestionsGate } from '@/components/onboarding/QuestionsGate';
import { ClerkProvider } from '@clerk/nextjs';
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, getOrganizationJsonLd, getWebSiteJsonLd, JsonLdScript } from '@/lib/seo';

const inter = localFont({
  src: './fonts/Inter-latin.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
});
const jakarta = localFont({
  src: './fonts/PlusJakartaSans-latin.woff2',
  weight: '200 800',
  style: 'normal',
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Taiyari Book — Prepare Smart. Practice More. Succeed.',
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Complete preparation platform for competitive exams in India (NEET, UPSC, SSC, CUET, Banking, Railways). Practice official shift PYQs, attempt CBT mock tests with rule-based analytics, and track live government application forms.',
  keywords: [
    'Competitive Exam Preparation India',
    'Previous Year Questions',
    'PYQ Papers with Solutions',
    'Online Mock Tests',
    'Live Government Forms',
    'Sarkari Result and Jobs Alerts',
    'Daily Current Affairs Notes PDF',
    'SSC CGL 2026',
    'NEET UG 2026',
    'CUET UG 2026',
    'UPSC CSE 2026',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  applicationName: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'Taiyari Book — Prepare Smart. Practice More. Succeed.',
    description:
      'Practice authentic shift PYQs, take realistic CBT mock tests, track live recruitment vacancies, and revise daily current affairs.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'TaiyariBook Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TaiyariBook — Prepare Smart. Practice More. Succeed.',
    description:
      'Practice authentic shift PYQs, take realistic CBT mock tests, track live recruitment vacancies, and revise daily current affairs.',
    images: [DEFAULT_OG_IMAGE],
    creator: '@taiyaribook',
    site: '@taiyaribook',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#4f46e5',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const organizationJsonLd = getOrganizationJsonLd();
  const websiteJsonLd = getWebSiteJsonLd();

  return (
    <html lang="en" className={`h-full scroll-smooth ${inter.variable} ${jakarta.variable}`}>
      <head>
        <JsonLdScript data={organizationJsonLd} />
        <JsonLdScript data={websiteJsonLd} />
      </head>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 selection:bg-brand-500 selection:text-white">
        <ClerkProvider>
          <AuthProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-brand-600 focus:text-white focus:font-bold focus:rounded-xl focus:shadow-lg focus:outline-none"
            >
              Skip to main content
            </a>
            <GuestClaim />
            <QuestionsGate />
            <Header />
            <main id="main-content" className="flex-1 w-full pb-16 lg:pb-0">
              {children}
            </main>
            <Footer />
            <MobileNav />
            <GlobalCommandPalette />
            <Analytics />
            <SpeedInsights />
          </AuthProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
