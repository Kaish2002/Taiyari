'use client';

import React from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  ChevronRight, 
  ArrowRight, 
  Zap, 
  Layers, 
  Target, 
  Sparkles, 
  ArrowLeft,
  FileText,
  Clock
} from 'lucide-react';
import { Exam, Subject, Topic } from '@/lib/types';

interface Props {
  exam: Exam;
  subject: Subject;
  stageName?: string | null;
  topics: Topic[];
  siblingSubjects?: Subject[];
  pyqYears?: number[];
  questionCount: number;
}

export function ExamSubjectClient({
  exam,
  subject,
  stageName,
  topics,
  siblingSubjects = [],
  pyqYears = [],
  questionCount,
}: Props) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HERO HEADER */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/exams" className="hover:text-slate-900 transition-colors">Exams</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href={`/exams/${exam.slug}`} className="hover:text-slate-900 transition-colors">{exam.name}</Link>
            {stageName && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-600 font-medium">{stageName}</span>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">{subject.name}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5 text-brand-600" />
                <span>{stageName ? `${stageName} • ` : ''}{exam.name} Section Hub</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {subject.name} for {exam.name}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Complete preparation syllabus for {subject.name}. Master every chapter with topic-wise verified PYQs, step-by-step solutions, key formulas, and timed drill simulations.
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <Link
                href={`/exams/${exam.slug}`}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{exam.name} Hub</span>
              </Link>

              <Link
                href={`/pyqs/practice?exam=${exam.slug}&subject=${subject.slug}`}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all flex items-center space-x-1.5"
              >
                <Zap className="w-4 h-4" />
                <span>Practice {subject.name} Qs</span>
              </Link>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Syllabus Chapters</span>
              <span className="text-xl font-black text-slate-900">{topics.length} Topics</span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Verified Question Bank</span>
              <span className="text-xl font-black text-brand-600">{questionCount} Qs Available</span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Solutions</span>
              <span className="text-xl font-black text-emerald-600">100% Step-by-Step</span>
            </div>
          </div>

          {/* Sibling Subjects Navigation */}
          {siblingSubjects.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
                Other {exam.name} Subjects:
              </span>
              {siblingSubjects.map((sub) => {
                const isCurrent = sub.id === subject.id;
                return (
                  <Link
                    key={sub.id}
                    href={`/exams/${exam.slug}/${sub.slug}`}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700'
                    }`}
                  >
                    {sub.name}
                  </Link>
                );
              })}
            </div>
          )}

        </div>
      </section>

      {/* 2. TOPICS / CHAPTERS GRID */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                {subject.name} Chapters & High-Yield Topics ({topics.length})
              </h2>
              <p className="text-xs text-slate-500">
                Select a chapter to start targeted question drills and view previous year questions.
              </p>
            </div>
          </div>

          {topics.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto">
              <Layers className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">Chapters being updated</h3>
              <p className="text-xs text-slate-500">
                Our academic team is currently verifying topic breakdowns for {subject.name}.
              </p>
              <Link
                href={`/pyqs/practice?exam=${exam.slug}&subject=${subject.slug}`}
                className="inline-block px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
              >
                Launch Subject Practice
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {topics.map((topic, idx) => (
                <div
                  key={topic.id}
                  className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="w-7 h-7 rounded-xl bg-brand-50 text-brand-700 text-xs font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        High Yield
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug">
                        <Link href={`/exams/${exam.slug}/${subject.slug}/${topic.slug}`}>
                          {topic.name}
                        </Link>
                      </h3>
                      {topic.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                          {topic.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      href={`/exams/${exam.slug}/${subject.slug}/${topic.slug}`}
                      className="text-xs font-bold text-brand-600 group-hover:text-brand-700 flex items-center space-x-1"
                    >
                      <span>Topic Question Bank</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>

                    <Link
                      href={`/pyqs/practice?exam=${exam.slug}&subject=${subject.slug}&topic=${topic.id}`}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                    >
                      Practice
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. RELATED PREPARATION ECOSYSTEM */}
        <div className="p-8 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-6">
          <div className="space-y-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Exam Preparation Tools
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              Continue Preparing for {exam.name}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Switch seamlessly between chapter drills, full-length CBT mocks, formula handbooks, and previous year shift papers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href={`/exams/${exam.slug}/pyq`}
              className="p-5 rounded-2xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 transition-all space-y-2 group"
            >
              <FileText className="w-5 h-5 text-amber-400" />
              <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                {exam.name} Solved PYQs
              </h4>
              <p className="text-xs text-slate-400">
                Official shift question papers with step-by-step solutions.
              </p>
            </Link>

            <Link
              href="/mock-tests"
              className="p-5 rounded-2xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 transition-all space-y-2 group"
            >
              <Clock className="w-5 h-5 text-emerald-400" />
              <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                Full Length CBT Mocks
              </h4>
              <p className="text-xs text-slate-400">
                Realistic exam interface with countdown timer and negative marking.
              </p>
            </Link>

            <Link
              href="/study-material"
              className="p-5 rounded-2xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 transition-all space-y-2 group"
            >
              <BookOpen className="w-5 h-5 text-indigo-400" />
              <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                Formula Sheets & Notes
              </h4>
              <p className="text-xs text-slate-400">
                High-yield revision notes and formulas for rapid retention.
              </p>
            </Link>
          </div>
        </div>

      </main>

    </div>
  );
}

export default ExamSubjectClient;
