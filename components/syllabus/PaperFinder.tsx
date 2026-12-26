'use client';

import { useState } from 'react';

interface Props {
  groups: { name: string; papers: [code: string, name: string][] }[];
  label: string;
  empty: string;
}

/** Every paper is in the page from the start, so search engines can read the list too. */
export function PaperFinder({ groups, label, empty }: Props) {
  const [query, setQuery] = useState('');
  const plain = (text: string) => text.toLowerCase().replace(/[.\s]/g, '');
  const wanted = plain(query);
  const found = groups
    .map((group) => ({ ...group, papers: group.papers.filter((paper) => plain(paper.join(' ')).includes(wanted)) }))
    .filter((group) => group.papers.length > 0);

  return (
    <div>
      <label className="block print:hidden">
        <span className="mb-1.5 block text-sm font-semibold">{label}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-[48px] w-full rounded-lg border-[1.5px] border-slate-400 bg-white px-4 text-base outline-none focus:border-[#0b4f6c] focus:ring-2 focus:ring-[#8fb8cc]"
        />
      </label>
      <div aria-live="polite" className="mt-3 max-h-[480px] overflow-y-auto rounded-xl border border-slate-200 print:max-h-none">
        {found.length === 0 && <p className="p-4 text-slate-600">{empty}</p>}
        {found.map((group) => (
          <section key={group.name}>
            <h3 className="sticky top-0 bg-[#eaf3f7] px-4 py-2 font-bold">{group.name} ({group.papers.length})</h3>
            <ul>
              {group.papers.map(([code, name]) => (
                <li key={code} className="flex gap-4 border-b border-slate-100 px-4 py-2.5 text-[15px]">
                  <b className="w-[72px] shrink-0 tabular-nums">{code}</b>
                  <span className="min-w-0">{name}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
