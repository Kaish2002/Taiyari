'use client';

import React from 'react';
import Link from 'next/link';
import {
  FileText,
  Clock,
  BookOpen,
  Sparkles,
  Award,
  Bell,
  ArrowRight,
  CheckCircle2,
  Layers,
  ChevronRight
} from 'lucide-react';
import { Exam } from '@/lib/types';

interface PreparationCardsProps {
  exam: Exam;
  onNavigateTab?: (tab: 'overview' | 'syllabus' | 'mock_tests' | 'pyqs' | 'study_material' | 'updates') => void;
}

export const PreparationCards: React.FC<PreparationCardsProps> = ({
  exam,
  onNavigateTab
}) => {
  const isNeet = exam.slug === 'neet' || exam.name.toLowerCase().includes('neet');
  const examName = isNeet ? 'NEET' : exam.name;

  const cards = [
    {
      id: 'pyqs',
      title: 'PYQs',
      tagline: 'Practice Previous Year Questions',
      features: ['Year-wise PYQs', 'Subject-wise PYQs', 'Chapter-wise PYQs'],
      cta: 'Practice PYQs →',
      icon: FileText,
      iconColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
      actionHref: `/pyqs?exam=${exam.slug}`,
      tabId: 'pyqs' as const,
    },
    {
      id: 'mock_tests',
      title: 'Mock Tests',
      tagline: 'Test yourself with exam-pattern mock tests',
      features: ['Full-length mocks', 'Subject tests', 'Chapter tests'],
      cta: 'Take a Mock →',
      icon: Clock,
      iconColor: 'text-amber-600 bg-amber-50 border-amber-200',
      actionHref: '#mock-tests-preview',
      tabId: 'mock_tests' as const,
    },
    {
      id: 'study_material',
      title: 'Study Material',
      tagline: `Notes and resources for ${examName} preparation`,
      features: isNeet
        ? ['Physics Formulas', 'Chemistry Reactions', 'Biology NCERT Notes']
        : ['Formula sheets', 'Revision capsules', 'Core concepts'],
      cta: 'View Material →',
      icon: BookOpen,
      iconColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      actionHref: '#study-material-section',
      tabId: 'study_material' as const,
    },
    {
      id: 'current_affairs',
      title: 'Current Affairs',
      tagline: 'Stay updated with important developments',
      features: isNeet
        ? ['Daily 10 MCQs', 'Health & Science news', 'Exam relevance']
        : ['Daily 10 MCQs', 'National & Regional news', 'Exam relevance'],
      cta: 'Read Current Affairs →',
      icon: Sparkles,
      iconColor: 'text-purple-600 bg-purple-50 border-purple-200',
      actionHref: '/current-affairs',
      tabId: 'overview' as const,
    },
    {
      id: 'syllabus',
      title: 'Syllabus',
      tagline: `Complete ${examName} syllabus with subject-wise topics`,
      features: isNeet
        ? ['Chapter weightage', 'Class 11 & 12 topics', 'NTA guidelines']
        : ['Tier/Stage breakdown', 'Subject-wise modules', 'Official guidelines'],
      cta: 'View Syllabus →',
      icon: Award,
      iconColor: 'text-blue-600 bg-blue-50 border-blue-200',
      actionHref: '#exam-overview-section',
      tabId: 'syllabus' as const,
    },
    {
      id: 'exam_updates',
      title: 'Exam Updates',
      tagline: 'Latest notifications, dates and important announcements',
      features: isNeet
        ? ['Official notifications', 'Admit card alerts', 'Counselling dates']
        : ['Official notifications', 'Admit card alerts', 'Result & Merit dates'],
      cta: 'View Updates →',
      icon: Bell,
      iconColor: 'text-rose-600 bg-rose-50 border-rose-200',
      actionHref: '#latest-updates-section',
      tabId: 'updates' as const,
    },
  ];

  const handleCardClick = (card: typeof cards[0], e: React.MouseEvent) => {
    if (card.actionHref.startsWith('#')) {
      e.preventDefault();
      const id = card.actionHref.substring(1);
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (onNavigateTab && card.tabId) {
        onNavigateTab(card.tabId);
      }
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-1 text-center sm:text-left">
        <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center justify-center sm:justify-start gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          <span>Preparation Ecosystem</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Prepare for {isNeet ? 'NEET UG' : exam.name}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Everything you need for comprehensive, authentic, and exam-oriented preparation.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="clay-card p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all duration-200 flex flex-col justify-between space-y-5 group"
            >
              <div className="space-y-4">

                {/* Header Icon + Title */}
                <div className="flex items-center space-x-3.5">
                  <div className={`w-11 h-11 rounded-2xl ${card.iconColor} border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 group-hover:text-brand-600 transition-colors">
                      {card.title}
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Curated Module
                    </span>
                  </div>
                </div>

                {/* Subtitle / Tagline */}
                <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
                  {card.tagline}
                </p>

                {/* Feature Bullet Points */}
                <ul className="space-y-1.5 pt-1 text-xs text-slate-600 font-medium">
                  {card.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

              </div>

              {/* Bottom CTA Button */}
              <div className="pt-3 border-t border-slate-100">
                <Link
                  href={card.actionHref}
                  onClick={(e) => handleCardClick(card, e)}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-brand-600 text-slate-800 hover:text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 group/btn border border-slate-200/80 hover:border-brand-600 shadow-2xs"
                >
                  <span>{card.cta}</span>
                </Link>
              </div>

            </div>
          );
        })}
      </div>
    </section>
  );
};

export default PreparationCards;
