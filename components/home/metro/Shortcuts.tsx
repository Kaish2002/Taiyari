import Link from 'next/link';
import { BarChart3, Bookmark, ClipboardCheck, FileText, LayoutGrid, MonitorCheck, Shuffle, Target, type LucideIcon } from 'lucide-react';
import { NIGHT } from './StopMark';

interface ShortcutsProps {
  exam: string;
  hasMocks: boolean;
  saved: number;
  /** Share of right answers, null before the first one. */
  right: number | null;
  openForms: number;
}

/** The ways to practise and everything around them, as icons under the map. */
export function Shortcuts({ exam, hasMocks, saved, right, openForms }: ShortcutsProps) {
  const places: { name: string; href: string; icon: LucideIcon; color: string; note?: string | null }[] = [
    { name: 'Past papers', href: `/pyqs?exam=${exam}#papers`, icon: FileText, color: '#38bdf8' },
    { name: 'Subjects', href: '#subjects', icon: Target, color: '#fbbf24' },
    { name: 'Mixed set', href: `/pyqs/practice?exam=${exam}&mode=today`, icon: Shuffle, color: '#34d399' },
    { name: 'Mock tests', href: `/mock-tests?exam=${exam}`, icon: MonitorCheck, color: '#f472b6', note: hasMocks ? null : 'Soon' },
    { name: 'Saved', href: '/bookmarks', icon: Bookmark, color: '#a78bfa', note: saved > 0 ? String(saved) : null },
    { name: 'My results', href: '/dashboard', icon: BarChart3, color: '#fb923c', note: right === null ? null : `${right}%` },
    { name: 'Live forms', href: '/live-forms', icon: ClipboardCheck, color: '#2dd4bf', note: openForms > 0 ? `${openForms} open` : null },
    { name: 'All exams', href: '/exams', icon: LayoutGrid, color: '#c7d2fe' },
  ];
  return (
    <nav aria-label="Shortcuts" className="rounded-[18px] bg-white px-2 py-6 shadow-xl shadow-brand-950/10 lg:px-5 lg:py-7">
      <ul className="grid grid-cols-4 gap-x-1 gap-y-7 lg:grid-cols-8">
        {places.map(({ name, href, icon: Icon, color, note }) => {
          const Tag = href.startsWith('#') ? 'a' : Link;
          return (
            <li key={name}>
              <Tag href={href} className="group flex flex-col items-center gap-2.5 whitespace-nowrap text-[13px] font-semibold text-slate-900 lg:text-[15px]">
                <span className="relative flex h-[52px] w-[52px] items-center justify-center rounded-2xl transition-transform group-hover:-translate-y-0.5 lg:h-16 lg:w-16" style={{ background: color, color: NIGHT }}>
                  <Icon aria-hidden className="h-6 w-6 lg:h-7 lg:w-7" />
                  {note && <span className="absolute -top-2.5 left-1/2 ml-0.5 rounded-full border-2 border-white px-1.5 py-px text-[11px] font-bold leading-tight text-white" style={{ background: NIGHT }}>{note}</span>}
                </span>
                {name}
              </Tag>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
