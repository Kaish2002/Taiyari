'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { BookOpenCheck, FileText, X } from 'lucide-react';
import { EXAM_THEMES, type ExamTheme } from '@/lib/pyq/examTheme';
import type { PaperAttempt, PaperCell, PaperRow, PaperTable } from '@/lib/pyq/paperTable';

/** Papers of one exam: a row per year or shift, with two papers to open and a live test. */
export function PaperTableBlock({ table, headingAction }: { table: PaperTable; headingAction?: React.ReactNode }) {
  const theme = EXAM_THEMES[table.theme];
  const [picked, setPicked] = useState(0);
  const tab = table.tabs[picked] ?? table.tabs[0];
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl">{table.title}</h2>
        {headingAction}
      </div>

      {table.tabs.length > 1 && (
        <div role="group" aria-label={`${table.title} years`} className="mb-3 flex gap-1.5 overflow-x-auto py-0.5 sm:gap-2">
          {table.tabs.map((t) => (
            <button
              key={t.name}
              type="button"
              aria-pressed={t === tab}
              onClick={() => setPicked(table.tabs.indexOf(t))}
              className={`min-h-11 flex-1 whitespace-nowrap rounded-xl border px-2 text-[13px] sm:flex-none sm:px-5 ${
                t === tab ? `font-extrabold ${theme.chipOn}` : 'border-slate-300 bg-white font-semibold text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      {/* On phones the table runs to the screen's edges, so every button gets as much room as it can */}
      <div className="-mx-4 overflow-hidden border-y border-slate-200 bg-white sm:mx-0 sm:rounded-2xl sm:border">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[52px] min-[360px]:w-[64px] sm:w-[120px]" />
            <col />
            <col />
            <col className="w-[100px] min-[360px]:w-[104px] sm:w-[30%]" />
          </colgroup>
          <thead>
            <tr className="bg-navy-900 text-xs font-bold text-white sm:text-sm">
              {table.columns.map((c, i) => (
                <th key={c} scope="col" className={`py-2.5 font-bold ${i === 0 ? 'pl-3 text-left sm:pl-5' : 'px-1 text-center'}`}>{c}</th>
              ))}
            </tr>
          </thead>
          {tab.groups.map((group, i) => (
            <tbody key={group.heading || i}>
              {group.heading && (
                <tr>
                  <th colSpan={4} scope="rowgroup" className={`px-3 py-1.5 text-left text-sm font-extrabold sm:px-5 ${theme.band}`}>{group.heading}</th>
                </tr>
              )}
              {group.rows.map((row) => (
                <Row key={row.key} row={row} theme={theme} columns={table.columns} />
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}

function Row({ row, theme, columns }: { row: PaperRow; theme: ExamTheme; columns: PaperTable['columns'] }) {
  const [open, setOpen] = useState(false);
  const choiceId = useId();
  const several = row.attempts.length > 1;

  return (
    <>
      <tr className="border-t border-slate-200">
        <th scope="row" className="py-1.5 pl-3 text-left font-display text-[14px] font-extrabold leading-5 text-slate-900 min-[360px]:text-[17px] sm:pl-5 sm:text-lg">
          {row.label}
          {row.note && <span className={`block font-sans text-[11px] font-bold leading-[14px] ${theme.note}`}>{row.note}</span>}
        </th>
        {row.cells.map((cell, i) => (
          <td key={columns[i + 1]} className="px-[3px] py-1.5 sm:px-1.5">
            {cell ? <PaperLink cell={cell} row={row} theme={theme} /> : <Missing label={`No ${columns[i + 1]} paper`} />}
          </td>
        ))}
        <td className="py-1.5 pl-[3px] pr-3 sm:pl-1.5 sm:pr-5">
          {row.attempts.length === 0 && (
            <span className="flex h-[46px] items-center justify-center rounded-[10px] bg-slate-100 text-[13px] font-semibold text-slate-600">Soon</span>
          )}
          {row.attempts.length === 1 && <AttemptLink attempt={row.attempts[0]} row={row} theme={theme} />}
          {several && (
            <>
              {/* No room for two tests in a phone's column, so they open under the row */}
              <button
                type="button"
                aria-expanded={open}
                aria-controls={choiceId}
                aria-label={open ? `Close the live tests of ${row.title}` : `Attempt ${row.title}: choose the paper`}
                onClick={() => setOpen(!open)}
                className={`flex h-[46px] w-full items-center justify-center gap-1 rounded-[10px] text-sm font-bold md:hidden ${open ? 'bg-slate-200 text-slate-900' : theme.button}`}
              >
                {open ? <><X className="h-4 w-4" aria-hidden="true" /> Close</> : 'Attempt'}
              </button>
              <div className="hidden gap-1.5 md:flex">
                {row.attempts.map((a) => <AttemptLink key={a.name} attempt={a} row={row} theme={theme} />)}
              </div>
            </>
          )}
        </td>
      </tr>
      {several && (
        <tr id={choiceId} hidden={!open} className="md:hidden">
          <td colSpan={4} className="px-3 pb-2.5 pt-0.5">
            <div className="flex gap-1.5">
              {row.attempts.map((a) => <AttemptLink key={a.name} attempt={a} row={row} theme={theme} />)}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function PaperLink({ cell, row, theme }: { cell: PaperCell; row: PaperRow; theme: ExamTheme }) {
  const Icon = cell.format === 'PDF' ? FileText : BookOpenCheck;
  return (
    <Link
      href={cell.href}
      prefetch={false}
      aria-label={`${row.title}, ${cell.name}: ${cell.format}, ${cell.tag}`}
      className={`flex h-[46px] flex-col items-center justify-center rounded-[10px] border sm:flex-row sm:gap-2 ${theme.soft}`}
    >
      <span className="flex items-center gap-1 text-sm font-extrabold leading-[18px]">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {cell.format}
      </span>
      <span className="whitespace-nowrap text-[11px] font-semibold leading-[14px] text-slate-600 sm:text-xs">{cell.tag}</span>
    </Link>
  );
}

function AttemptLink({ attempt, row, theme }: { attempt: PaperAttempt; row: PaperRow; theme: ExamTheme }) {
  return (
    <Link
      href={attempt.href}
      prefetch={false}
      aria-label={`Attempt ${row.title}${attempt.name ? `, ${attempt.name}` : ''} live: ${attempt.meta}`}
      className={`flex h-[46px] min-w-0 flex-1 flex-col items-center justify-center rounded-[10px] text-sm font-bold leading-[18px] ${theme.button}`}
    >
      <span>Attempt{attempt.name && ` ${attempt.name}`}</span>
      <span className="whitespace-nowrap text-[11px] font-medium leading-[14px]">{attempt.meta}</span>
    </Link>
  );
}

function Missing({ label }: { label: string }) {
  return (
    <span className="flex h-[46px] items-center justify-center text-slate-500">
      <span aria-hidden="true">–</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
