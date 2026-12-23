import React from 'react';
import Link from 'next/link';
import { BookOpenCheck, CheckCircle2, Clock, Eye, FileText, KeyRound, PlayCircle, Target } from 'lucide-react';
import { launchedHubFor } from '@/lib/exams/launchedExams';
import { examTheme, markingLabel, paperSubjects } from '@/lib/pyq/examTheme';
import { paperSessionLabel, type LibraryPaper } from '@/lib/pyq/library';
import { EXAM_ICONS, ExamMotif } from './ExamCover';

/** One paper in the library: a cover in its exam's colours, the facts, then ways to open it. */
export function PaperCard({ paper }: { paper: LibraryPaper }) {
  const theme = examTheme(paper.exam.slug, paper.exam.category?.slug);
  const Icon = EXAM_ICONS[theme.key];
  const info = { examSlug: paper.exam.slug, tier: paper.tier, shift: paper.shift, title: paper.title };
  const session = paperSessionLabel(paper) || launchedHubFor(paper.exam)?.conductingBody;
  const subjects = paperSubjects(info);
  const marking = markingLabel(info);
  const hasQuestions = paper.question_count > 0;
  const questionTotal = paper.total_questions || paper.question_count;
  const page = `/pyqs/${paper.slug}`;
  const actions = [
    paper.pdfs.includes('paper') && { href: `${page}?view=paper`, icon: Eye, label: 'Question paper' },
    paper.pdfs.includes('solved') && { href: `${page}?view=solved`, icon: KeyRound, label: 'With solutions' },
    // The solved PDF already shows every question with its answer; without one, the questions do
    hasQuestions && !paper.pdfs.includes('solved') && { href: `${page}?view=questions`, icon: BookOpenCheck, label: 'Questions' },
    hasQuestions && { href: `${page}/attempt`, icon: PlayCircle, label: 'Attempt live' },
  ].filter((a) => a !== false);

  return (
    <article className={`group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 ${theme.ring}`}>
      <div className={`relative h-28 overflow-hidden px-5 py-4 text-white ${theme.cover}`}>
        <ExamMotif theme={theme.key} />
        <div className="relative flex h-full items-start justify-between gap-3">
          <div className="flex h-full min-w-0 flex-col items-start justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">
              <Icon className="h-3.5 w-3.5" />
              {paper.exam.short_code || paper.exam.name}
            </span>
            {session && <span className="max-w-full truncate text-xs font-semibold text-white/85">{session}</span>}
          </div>
          <span className={`font-display text-4xl font-extrabold leading-none tracking-tight drop-shadow ${theme.accent}`}>{paper.year}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-display text-base font-bold leading-snug text-slate-900">{paper.title}</h3>
        {subjects.length > 0 && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{subjects.join(' · ')}</p>}

        <ul className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
          {questionTotal > 0 && <Fact icon={FileText}>{questionTotal} questions</Fact>}
          {paper.duration_minutes ? <Fact icon={Clock}>{paper.duration_minutes} min</Fact> : null}
          {marking && (
            <Fact icon={Target} title="Marks for a right and a wrong answer">
              {marking} marking
            </Fact>
          )}
          {paper.has_answer_key && (
            <li className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" /> Official key
            </li>
          )}
        </ul>

        <div className="mt-auto pt-4">
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
            {actions.length > 0 ? (
              actions.map((a, i) => {
                // The last one offered is the most useful: the live attempt, else the solutions
                const main = i === actions.length - 1;
                return (
                  <Link
                    key={a.label}
                    href={a.href}
                    className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-bold transition-colors ${
                      main ? theme.primary : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                    } ${actions.length % 2 === 1 && main ? 'col-span-2' : ''}`}
                  >
                    <a.icon className="h-4 w-4" /> {a.label}
                  </Link>
                );
              })
            ) : (
              <p className="col-span-2 py-2 text-sm text-slate-600">Being prepared</p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function Fact({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title?: string; children: React.ReactNode }) {
  return (
    <li title={title} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 ring-1 ring-slate-200">
      <Icon className="h-3.5 w-3.5 text-slate-500" /> {children}
    </li>
  );
}
