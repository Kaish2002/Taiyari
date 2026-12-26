import Link from 'next/link';
import { syllabusPath } from '@/lib/syllabus';
import { pick, type Lang, type Section, type SyllabusGuide, type Text } from '@/lib/syllabus/types';
import { isApplicationClosed } from '@/lib/live-forms/structuredData';
import { CutoffTrend } from './CutoffTrend';
import { PaperFinder } from './PaperFinder';
import { PrintButton } from './PrintButton';

const COLOURS = ['#ffd166', '#9bdccb', '#a9cdf5', '#f6b5a2', '#d3c1f2', '#d5e08d'];

const UI = {
  home: ['Syllabus', 'सिलेबस'],
  save: ['Save PDF', 'PDF सेव करें'],
  other: ['हिंदी में पढ़ें', 'Read in English'],
  onPage: ['On this page', 'इस पेज पर'],
  faq: ['Questions and answers', 'सवाल-जवाब'],
  sources: ['Sources', 'स्रोत'],
  lastDate: ['Last date to apply', 'आवेदन की अंतिम तिथि'],
  fee: ['Pay the fee by', 'फीस की अंतिम तिथि'],
  closed: ['Applications closed on', 'आवेदन बंद हुए'],
  form: ['See form details', 'फ़ॉर्म की जानकारी देखें'],
  updated: ['Checked on', 'जांच की तारीख'],
  search: ['Search by subject or code, such as Law or HUQP18', 'विषय या कोड से खोजें, जैसे Hindi या HUQP18'],
  none: ['No paper matches. It may have been dropped this year. See what changed below.', 'कोई पेपर नहीं मिला। हो सकता है वह इस साल हटा दिया गया हो। नीचे बदलाव देखें।'],
} satisfies Record<string, Text>;

const formatDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

function SectionBody({ section, lang }: { section: Section; lang: Lang }) {
  const t = (text: Text) => pick(text, lang);

  switch (section.kind) {
    case 'table':
      return (
        <table className="w-full table-fixed border-collapse text-[15px] sm:text-base">
          {section.head && (
            <thead>
              <tr>{section.head.map((cell, i) => <th key={i} scope="col" className="border-b border-slate-300 py-2.5 pr-3 text-left align-bottom text-sm font-semibold text-slate-600">{t(cell)}</th>)}</tr>
            </thead>
          )}
          <tbody>
            {section.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, i) => i === 0
                  ? <th key={i} scope="row" className="border-b border-slate-200 py-2.5 pr-3 text-left align-top font-normal text-slate-600">{t(cell)}</th>
                  : <td key={i} className="break-words border-b border-slate-200 py-2.5 pr-3 align-top font-semibold">{t(cell)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'topics':
      return (
        <div className="space-y-2">
          {section.groups.map((group, i) => (
            <div key={i} className="overflow-hidden rounded-xl bg-slate-100 sm:grid sm:grid-cols-[210px_1fr]">
              <div className="px-4 py-3 sm:py-4" style={{ background: COLOURS[i % COLOURS.length] }}>
                <h3 className="text-[17px] font-bold leading-snug">{t(group.name)}</h3>
                {group.meta && <p className="text-sm">{t(group.meta)}</p>}
              </div>
              <ul className={`grid gap-x-5 gap-y-1.5 px-4 py-3.5 text-[15px] leading-snug ${group.topics.length > 3 ? 'grid-cols-2' : ''}`}>
                {group.topics.map((topic, n) => <li key={n}>{t(topic)}</li>)}
              </ul>
            </div>
          ))}
        </div>
      );
    case 'cutoff':
      return <CutoffTrend from={t(section.from)} to={t(section.to)} min={section.min} max={section.max} ticks={section.ticks} sets={section.sets.map((s) => ({ ...s, name: t(s.name) }))} />;
    case 'bars':
      return (
        <ul className="space-y-3">
          {section.rows.map((row, i) => (
            <li key={i} className="flex items-center gap-3 text-[15px]">
              <span className="w-28 shrink-0 leading-snug sm:w-44">{t(row.name)}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200"><span className="block h-full bg-[#0b4f6c]" style={{ width: `${row.percent}%` }} /></span>
              <b className="w-[86px] shrink-0">{t(row.value)}</b>
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className="border-l-4 border-[#0b4f6c] sm:flex sm:border-l-0 sm:border-t-4">
          {section.items.map((item, i) => (
            <li key={i} className="px-4 py-2 font-semibold leading-snug sm:flex-1 sm:px-0 sm:pr-4 sm:pt-3"><span className="block text-sm text-slate-600">{i + 1}</span>{t(item)}</li>
          ))}
        </ol>
      );
    case 'tips':
      return <ol className="list-decimal space-y-2.5 pl-5 leading-relaxed">{section.items.map((item, i) => <li key={i}>{t(item)}</li>)}</ol>;
    case 'papers':
      return <PaperFinder groups={section.groups.map((g) => ({ ...g, name: t(g.name) }))} label={t(UI.search)} empty={t(UI.none)} />;
    case 'text':
      return null;
  }
}

export function SyllabusGuidePage({ guide, lang }: { guide: SyllabusGuide; lang: Lang }) {
  const t = (text: Text) => pick(text, lang);
  const other: Lang = lang === 'en' ? 'hi' : 'en';
  const closed = isApplicationClosed(guide.lastDate);
  const contents = [...guide.sections.map((s) => ({ id: s.id, title: t(s.title) })), { id: 'faq', title: t(UI.faq) }];
  const formLink = `/live-forms/${guide.formSlug}`;
  let colour = 0;

  return (
    <article lang={lang} className="bg-white text-[#14222d] [print-color-adjust:exact] [&_h1]:font-display [&_h2]:font-display [&_h3]:font-display">
      {/* Not <header> or <footer>: the site hides those when a page is printed or saved as PDF */}
      <div className="bg-[#0b3347] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_520px] lg:gap-12 lg:py-10">
          <div>
            <nav className="text-sm text-[#b9d0dc]"><Link href="/syllabus" className="hover:underline">{t(UI.home)}</Link> / {t(guide.exam)}</nav>
            <h1 className="mt-3 text-[30px] font-extrabold leading-[1.2] sm:text-[42px]">{t(guide.heading)}</h1>
            <p className="mt-3 max-w-[48ch] leading-relaxed text-[#dbe8ef]">{t(guide.lead)}</p>
            <div className="mt-5 flex flex-wrap gap-2.5 print:hidden">
              <PrintButton className="min-h-[46px] rounded-lg bg-[#ffd166] px-5 font-bold text-[#14222d] hover:bg-[#ffdc88]">{t(UI.save)}</PrintButton>
              <Link href={syllabusPath(guide.slug, other)} lang={other} hrefLang={other} className="flex min-h-[46px] items-center rounded-lg border-[1.5px] border-[#7fa3b5] px-5 font-bold hover:bg-white/10">{t(UI.other)}</Link>
            </div>
          </div>
          <div className="space-y-1 overflow-hidden rounded-2xl text-[#14222d]">
            <dl className="grid grid-cols-3 gap-3 bg-white px-4 py-3.5 sm:px-5">
              {guide.stats.map((stat, i) => (
                <div key={i} className="flex flex-col-reverse justify-end">
                  <dt className="text-[13px] leading-snug text-slate-600">{t(stat.label)}</dt>
                  <dd className="font-display text-[23px] font-extrabold leading-tight sm:text-[30px]">{t(stat.value)}</dd>
                </div>
              ))}
            </dl>
            {guide.map.map((row, r) => (
              <div key={r} className="flex gap-1">
                {row.map((item, i) => (
                  <div key={i} className="flex min-h-[92px] min-w-0 basis-0 flex-col justify-between gap-2 p-3 sm:min-h-[104px] sm:p-4" style={{ flexGrow: item.weight, background: COLOURS[colour++ % COLOURS.length] }}>
                    <b className="font-display text-[15px] leading-snug sm:text-[17px]">{t(item.name)}</b>
                    <span className="text-[13px] leading-snug sm:text-sm">{t(item.note)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-7 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14 lg:py-10">
        <aside className="self-start print:hidden lg:sticky lg:top-24">
          <details className="rounded-xl border-[1.5px] border-slate-300 px-4 py-3 lg:hidden">
            <summary className="cursor-pointer font-bold">{t(UI.onPage)}</summary>
            <ul className="mt-2">{contents.map((c) => <li key={c.id}><a href={`#${c.id}`} className="block py-2 text-slate-700">{c.title}</a></li>)}</ul>
          </details>
          <nav aria-label={t(UI.onPage)} className="hidden lg:block">
            <p className="mb-2 font-bold">{t(UI.onPage)}</p>
            <ul>{contents.map((c) => <li key={c.id}><a href={`#${c.id}`} className="block py-1.5 text-[15px] text-slate-600 hover:text-[#0b5a7d] hover:underline">{c.title}</a></li>)}</ul>
          </nav>
          <div className="mt-4 flex items-center justify-between gap-3 lg:block lg:border-t lg:border-slate-200 lg:pt-4">
            <p className="text-sm text-slate-600">{t(closed ? UI.closed : UI.lastDate)}<b className="block text-lg text-[#14222d]">{formatDate(guide.lastDate, lang)}</b>{!closed && guide.feeLastDate && <span className="text-rose-700">{t(UI.fee)}: {formatDate(guide.feeLastDate, lang)}</span>}</p>
            <Link href={formLink} className="font-semibold text-[#0b5a7d] underline underline-offset-4 lg:mt-2 lg:inline-block">{t(UI.form)}</Link>
          </div>
        </aside>

        <div className="min-w-0 space-y-10">
          {guide.sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="mb-2.5 text-2xl font-extrabold leading-snug sm:text-[27px]">{t(section.title)}</h2>
              {section.intro && <p className="mb-4 max-w-[70ch] leading-relaxed text-slate-700">{t(section.intro)}</p>}
              <SectionBody section={section} lang={lang} />
              {section.note && <p className="mt-4 rounded-xl bg-[#eaf3f7] px-4 py-3.5 leading-relaxed">{t(section.note)}</p>}
            </section>
          ))}
          <section id="faq" className="scroll-mt-24">
            <h2 className="mb-2.5 text-2xl font-extrabold sm:text-[27px]">{t(UI.faq)}</h2>
            <dl>
              {guide.faqs.map((faq, i) => (
                <div key={i} className="border-b border-slate-200 py-3.5">
                  <dt className="font-bold">{t(faq.q)}</dt>
                  <dd className="mt-1 leading-relaxed text-slate-700">{t(faq.a)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="text-sm text-slate-600">
            <p className="font-bold">{t(UI.sources)}</p>
            <ul className="mt-1 space-y-1">{guide.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words text-[#0b5a7d] underline underline-offset-2">{t(s.name)}</a></li>)}</ul>
            <p className="mt-2">{t(UI.updated)}: {formatDate(guide.updated, lang)}</p>
          </div>
        </div>
      </div>
    </article>
  );
}
