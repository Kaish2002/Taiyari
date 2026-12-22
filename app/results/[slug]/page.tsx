import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { 
  Award, 
  Calendar, 
  FileText, 
  ExternalLink, 
  Download, 
  ArrowLeft, 
  CheckCircle2, 
  ShieldCheck, 
  Layers, 
  BookOpen, 
  Clock 
} from 'lucide-react';
import { getResultBySlug, examResultsData } from '@/lib/data/resultsData';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

interface ResultPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return examResultsData.map((result) => ({
    slug: result.slug,
  }));
}

export async function generateMetadata({ params }: ResultPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = getResultBySlug(slug);

  if (!result) {
    return constructMetadata({
      title: 'Result Not Found — TaiyariBook',
      description: 'The requested examination result was not found on TaiyariBook.',
      canonicalPath: `/results/${slug}`,
      noIndex: true,
    });
  }

  const title = `${result.resultTitle} Declared — Cut-offs, Scorecard & Merit List`;
  const description = `${result.resultTitle} declared on ${result.declaredDateFormatted}. Check official qualifying cut-offs, download result notification PDF, and check scorecard for ${result.examName} on TaiyariBook.`;

  return constructMetadata({
    title,
    description,
    noIndex: !result.verified,
    canonicalPath: `/results/${slug}`,
    keywords: [
      result.resultTitle,
      result.examName,
      `${result.examName} Result ${result.stage}`,
      'Cut-off Marks PDF',
      'Merit List Roll Number',
      'Scorecard Download',
    ],
  });
}

export default async function ResultDetailPage({ params }: ResultPageProps) {
  const { slug } = await params;
  const result = getResultBySlug(slug);

  if (!result) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Results', url: '/results' },
    { name: result.resultTitle, url: `/results/${slug}` },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Back navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-semibold text-slate-400">
            Official Result ID: <code className="text-slate-600 font-mono">{result.id}</code>
          </span>
        </div>

        {/* Hero Header Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-amber-200/90 shadow-sm relative overflow-hidden space-y-4">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600" />

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>LIVE RESULT UPDATE</span>
            </span>

            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="capitalize">{result.status}</span>
            </span>

            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Declared on {result.declaredDateFormatted}</span>
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {result.resultTitle}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-amber-800 mt-0.5">
              {result.examName} • {result.stage}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2.5">
              {result.description}
            </p>
          </div>

          {/* Action Row */}
          <div className="pt-3 flex flex-wrap items-center gap-3">
            {result.pdfUrl && (
              <a
                href={result.pdfUrl}
                download={`${result.slug}-result.pdf`}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-all inline-flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Download Result PDF</span>
              </a>
            )}

            {result.officialUrl && (
              <a
                href={result.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm transition-colors inline-flex items-center space-x-1.5"
              >
                <span>Official Authority Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Detail Sections: Cut-offs & Merit List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cut-off Section */}
          <div id="cutoff" className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-3">
            <div className="flex items-center space-x-2 text-slate-900 font-bold text-base">
              <Award className="w-5 h-5 text-amber-600" />
              <h3>Category-Wise Cut-Off Marks</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Official minimum qualifying cut-off percentiles and aggregate scores released for General, EWS, OBC, SC, and ST categories.
            </p>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                <span className="text-slate-600">Unreserved (UR)</span>
                <span className="font-bold text-slate-900">Available in PDF</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                <span className="text-slate-600">OBC / EWS</span>
                <span className="font-bold text-slate-900">Available in PDF</span>
              </div>
              <div className="flex justify-between py-1 font-semibold">
                <span className="text-slate-600">SC / ST / PwD</span>
                <span className="font-bold text-slate-900">Available in PDF</span>
              </div>
            </div>
            {result.pdfUrl ? (
              <a
                href={result.pdfUrl}
                download={`${result.slug}-cutoffs.pdf`}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>Download Cut-off Notice PDF</span>
              </a>
            ) : result.officialUrl ? (
              <a
                href={result.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>View Official Cut-off Notice</span>
              </a>
            ) : null}
          </div>

          {/* Merit List & Scorecard */}
          <div id="merit-list" className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-3">
            <div className="flex items-center space-x-2 text-slate-900 font-bold text-base">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h3>Scorecard & Merit Verification</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Check candidate marks, raw scores, normalized marks, and qualifying status for the next selection tier.
            </p>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                <span className="text-slate-600">Scorecard Portal</span>
                <span className="font-bold text-emerald-600">Active</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                <span className="text-slate-600">Roll Number Search</span>
                <span className="font-bold text-slate-900">Included in PDF</span>
              </div>
              <div className="flex justify-between py-1 font-semibold">
                <span className="text-slate-600">Next Stage Preparation</span>
                <span className="font-bold text-amber-600">Starts Now</span>
              </div>
            </div>
            {result.officialUrl && (
              <a
                href={result.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
              >
                <span>Access Scorecard on Official Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Next Stage Preparation Launcher */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-900 text-white shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-300">Next Step</span>
              <h3 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                Qualified for the Next Stage? Start Practice Now
              </h3>
              <p className="text-xs text-slate-300 max-w-xl mt-1">
                Solve authentic previous year shift papers and take full-length computer-based simulation tests for the next selection stage.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/pyqs/practice"
                className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all inline-flex items-center space-x-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Practice Drills</span>
              </Link>
              <Link
                href="/mock-tests"
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all inline-flex items-center space-x-1.5"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Full Mock Tests</span>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
    </>
  );
}
