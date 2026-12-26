// Trigger fresh Vercel production deployment - verified lib/types sync
import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: typeof __dirname !== 'undefined' ? path.resolve(__dirname) : path.resolve(process.cwd()),
  eslint: {
    ignoreDuringBuilds: true,
  },
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'fgeynvegdligvuqwprks.supabase.co',
        pathname: '/storage/v1/object/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'www.taiyaribook.com',
      },
      {
        protocol: 'https',
        hostname: 'taiyaribook.com',
      },
      {
        protocol: 'https',
        hostname: 'www.taiyaribook.in',
      },
      {
        protocol: 'https',
        hostname: 'taiyaribook.in',
      },
    ],
  },
  async rewrites() {
    // The first page of the PYQ archives is cached whole; links that ask for another page or
    // a section go to a page that reads the query. The address stays the same.
    const archives = ['/exams/:slug/pyq', '/exams/:slug/pyq/:year(\\d{4})'];
    return {
      beforeFiles: [
        ...archives.flatMap((source) =>
          ['page', 'section'].map((key) => ({
            source,
            has: [{ type: 'query' as const, key }],
            destination: `${source.replace('(\\d{4})', '')}/browse`,
          }))
        ),
        {
          source: '/pyqs/:slug',
          has: [{ type: 'query' as const, key: 'view', value: '(?<view>[a-z_]+)' }],
          destination: '/pyqs/:slug/view/:view',
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    // Short exam addresses. /upsc is printed on every page of the UPSC PYQ PDFs.
    const shortExamAddresses = ['upsc', 'ssc', 'neet'].map((exam) => ({
      source: `/${exam}`,
      destination: `/exams/${exam}`,
      permanent: false,
    }));

    return [
      ...shortExamAddresses,
      // Addresses printed in PDFs that students already have. These paths never had a page.
      { source: '/exams/:slug/pyqs', destination: '/exams/:slug/pyq', permanent: true },
      { source: '/exams/:slug/pyqs/:year(\\d{4})', destination: '/exams/:slug/pyq/:year', permanent: true },
      {
        source: '/live-forms/:exam',
        has: [{ type: 'query' as const, key: 'utm_source', value: 'exam_guide' }],
        destination: '/live-forms',
        permanent: false,
      },
    ];
  },
  async headers() {
    const cspDirectives = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://accounts.google.com https://clerk.taiyaribook.com https://clerk.taiyaribook.in https://desired-pup-9624.clerk.accounts.dev https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "img-src 'self' data: blob: https://fgeynvegdligvuqwprks.supabase.co https://*.googleusercontent.com https://images.unsplash.com https://www.taiyaribook.com https://taiyaribook.com https://www.taiyaribook.in https://taiyaribook.in https://img.clerk.com",
      "connect-src 'self' https://fgeynvegdligvuqwprks.supabase.co wss://fgeynvegdligvuqwprks.supabase.co https://va.vercel-scripts.com https://vitals.vercel-insights.com https://accounts.google.com https://clerk.taiyaribook.com https://clerk.taiyaribook.in https://desired-pup-9624.clerk.accounts.dev",
      "worker-src 'self' blob:",
      "frame-src 'self' https://accounts.google.com https://clerk.taiyaribook.com https://clerk.taiyaribook.in https://desired-pup-9624.clerk.accounts.dev https://www.youtube-nocookie.com https://fgeynvegdligvuqwprks.supabase.co https://challenges.cloudflare.com",
      "object-src 'self' https://fgeynvegdligvuqwprks.supabase.co",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ];

    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Content-Security-Policy',
            value: cspDirectives.join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;

