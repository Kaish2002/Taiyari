'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Layers } from 'lucide-react';
import { getSubjectDrillTheme } from '@/components/home/subjectDrillTheme';

interface MobileSubjectCardProps {
  subject: {
    id?: string;
    name: string;
    slug?: string;
    topicNames: string[];
  };
  index: number;
  targetExamSlug?: string;
  isPersonalizedMode?: boolean;
}

export const MobileSubjectCard: React.FC<MobileSubjectCardProps> = ({
  subject,
  index,
  targetExamSlug,
  isPersonalizedMode,
}) => {
  const href = isPersonalizedMode && targetExamSlug
    ? `/pyqs/practice?exam=${targetExamSlug}&subject=${subject.slug || ''}`
    : `/pyqs/practice?subject=${subject.slug || ''}`;

  const theme = getSubjectDrillTheme(subject.slug, subject.name, index);
  const drillLabel = subject.name.toLowerCase().includes('computer')
    ? 'Drill Computer'
    : `Drill ${subject.name.split(' ')[0]}`;

  return (
    <div className={`clay-card h-full p-4 rounded-2xl bg-white border border-slate-200/90 ${theme.cardBorderHover} shadow-xs flex flex-col justify-between space-y-3 group/card`}>
      <div className="space-y-2.5">
        {/* Header: Two-digit index badge + Subject name */}
        <div className="flex items-center gap-2.5">
          <div className={`w-7 h-7 rounded-lg ${theme.numberBadge} flex items-center justify-center font-black text-xs shrink-0`}>
            {String(index + 1).padStart(2, '0')}
          </div>
          <h3 className="text-sm font-bold text-slate-900 truncate leading-snug">
            {subject.name}
          </h3>
        </div>

        {/* Key Topics Chips */}
        {subject.topicNames && subject.topicNames.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {subject.topicNames.slice(0, 3).map((topic, tIdx) => (
              <span
                key={`${topic}-${tIdx}`}
                className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-semibold truncate max-w-full ${theme.getTopicTagClass(tIdx)}`}
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <Link
        href={href}
        className={`w-full min-h-[44px] rounded-xl ${theme.button} font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-2xs group`}
      >
        <span>{drillLabel}</span>
        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </div>
  );
};

export default MobileSubjectCard;
