'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Award,
  Clock,
  FileText,
  Calendar,
  HelpCircle,
  ChevronDown,
  Building2,
  FileCheck,
  GraduationCap,
  ShieldCheck,
  AlertCircle,
  Layers,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { Exam } from '@/lib/types';

interface ExamOverviewProps {
  exam: Exam;
}

export const ExamOverview: React.FC<ExamOverviewProps> = ({ exam }) => {
  const isNeet = exam.slug === 'neet';
  const [activeAccordion, setActiveAccordion] = useState<string>('eligibility');

  const toggleAccordion = (id: string) => {
    setActiveAccordion(activeAccordion === id ? '' : id);
  };

  const conductingBody = exam.conducting_body || (isNeet ? 'NTA (National Testing Agency)' : (exam.category?.name || 'Official Examination Board'));
  const tiers = exam.exam_pattern?.tiers || [];
  const firstTier = tiers.length > 0 ? tiers[0] : null;

  // Derive positive and negative marks dynamically
  const positiveMarks = firstTier?.total_marks && firstTier?.total_questions
    ? (firstTier.total_marks / firstTier.total_questions).toFixed(1).replace(/\.0$/, '')
    : (isNeet ? '4' : '1');

  const negativeMarksText = firstTier?.negative_marking !== undefined
    ? (firstTier.negative_marking === 0 ? 'No Negative Marking' : `-${firstTier.negative_marking} Marks`)
    : (isNeet ? '-1 Mark' : 'As per notification');

  const sections = [
    {
      id: 'eligibility',
      title: 'Eligibility Criteria',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600 bg-emerald-50',
      content: isNeet ? (
        <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <h4 className="font-bold text-slate-900 text-sm">Age Limit</h4>
            <p>
              Candidates must have completed a minimum of <strong>17 years of age</strong> on or before 31st December of the year of admission. There is <strong>no upper age limit</strong> for appearing in NEET UG as per Supreme Court & NMC guidelines.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <h4 className="font-bold text-slate-900 text-sm">Educational Qualification & Aggregate Marks</h4>
            <p>
              Must have passed <strong>10+2 (Higher Secondary)</strong> or equivalent with <strong>Physics, Chemistry, Biology/Biotechnology, and English</strong> as core subjects.
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-600 font-medium pl-1">
              <li><strong>General / EWS Category:</strong> Minimum 50% aggregate marks in PCB subjects.</li>
              <li><strong>OBC-NCL / SC / ST:</strong> Minimum 40% aggregate marks in PCB.</li>
              <li><strong>PwD Candidates:</strong> Minimum 45% aggregate marks in PCB.</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <h4 className="font-bold text-slate-900 text-sm">Nationality</h4>
            <p>
              Indian Nationals, Non-Resident Indians (NRIs), Overseas Citizens of India (OCIs), Persons of Indian Origin (PIOs), and Foreign Nationals are eligible.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {/* Educational Qualification */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2.5">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-brand-600" />
              <span>Educational Qualification & Requirements</span>
            </h4>
            <p className="text-slate-700 leading-relaxed font-medium">
              {exam.eligibility || 'Candidates must satisfy the official educational qualification criteria as prescribed in the notification issued by the conducting authority.'}
            </p>
            {exam.exam_level && (
              <div className="pt-1">
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-brand-50 text-brand-700 border border-brand-200">
                  Level: {exam.exam_level}
                </span>
              </div>
            )}
          </div>

          {/* Selection Stages */}
          {exam.selection_process && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Selection Process & Stages</span>
              </h4>
              <p className="text-slate-700 leading-relaxed">
                {exam.selection_process}
              </p>
            </div>
          )}

          {/* Domicile & Nationality */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">Nationality & Domicile</h4>
            <p className="text-slate-600 leading-relaxed">
              Candidates must be citizens of India
              {exam.state && exam.state !== 'National'
                ? `. Domicile and reservation rules as per the Government of ${exam.state} apply for state-quota benefits and fee relaxations.`
                : '. Category-wise reservations and age concessions apply as per central government norms.'}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'pattern',
      title: 'Exam Pattern & Question Structure',
      icon: Award,
      iconColor: 'text-brand-600 bg-brand-50',
      content: isNeet ? (
        <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            NEET UG consists of <strong>200 multiple-choice questions (MCQs)</strong>, out of which candidates have to answer <strong>180 questions</strong>.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Section A (Compulsory)</th>
                  <th className="p-3">Section B (Any 10 of 15)</th>
                  <th className="p-3">Total Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                <tr>
                  <td className="p-3 font-bold text-slate-900">Physics</td>
                  <td className="p-3">35 Questions (140 Marks)</td>
                  <td className="p-3">15 Questions (Attempt 10 = 40 Marks)</td>
                  <td className="p-3 font-bold text-brand-600">180 Marks</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900">Chemistry</td>
                  <td className="p-3">35 Questions (140 Marks)</td>
                  <td className="p-3">15 Questions (Attempt 10 = 40 Marks)</td>
                  <td className="p-3 font-bold text-brand-600">180 Marks</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900">Botany</td>
                  <td className="p-3">35 Questions (140 Marks)</td>
                  <td className="p-3">15 Questions (Attempt 10 = 40 Marks)</td>
                  <td className="p-3 font-bold text-emerald-600">180 Marks</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900">Zoology</td>
                  <td className="p-3">35 Questions (140 Marks)</td>
                  <td className="p-3">15 Questions (Attempt 10 = 40 Marks)</td>
                  <td className="p-3 font-bold text-emerald-600">180 Marks</td>
                </tr>
                <tr className="bg-slate-50 font-black text-slate-900">
                  <td className="p-3">Total</td>
                  <td className="p-3">140 Questions</td>
                  <td className="p-3">Attempt 40 Questions</td>
                  <td className="p-3 text-brand-700">720 Marks (200 Mins)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : tiers.length > 0 ? (
        <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            Official examination tier structure and question distribution for <strong>{exam.name}</strong> as conducted by <strong>{conductingBody}</strong>:
          </p>

          <div className="space-y-3">
            {tiers.map((tierItem, tIdx) => (
              <div key={tIdx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
                  <h4 className="font-black text-slate-900 text-sm sm:text-base">
                    {tierItem.tier}
                  </h4>
                  {tierItem.mode && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-slate-200 text-slate-700">
                      {tierItem.mode}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  {tierItem.duration_minutes !== undefined && tierItem.duration_minutes > 0 && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Duration</span>
                      <span className="font-extrabold text-slate-900">{tierItem.duration_minutes} Mins</span>
                    </div>
                  )}
                  {tierItem.total_questions !== undefined && tierItem.total_questions > 0 && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Questions</span>
                      <span className="font-extrabold text-slate-900">{tierItem.total_questions} Questions</span>
                    </div>
                  )}
                  {tierItem.total_marks !== undefined && tierItem.total_marks > 0 && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Total Marks</span>
                      <span className="font-extrabold text-brand-600">{tierItem.total_marks} Marks</span>
                    </div>
                  )}
                  {tierItem.negative_marking !== undefined && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Negative Marking</span>
                      <span className="font-extrabold text-rose-600">
                        {tierItem.negative_marking === 0 ? 'None' : `-${tierItem.negative_marking}`}
                      </span>
                    </div>
                  )}
                </div>

                {tierItem.sections && tierItem.sections.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Papers & Sectional Breakdown:
                    </span>
                    <ul className="space-y-1 pl-1">
                      {tierItem.sections.map((secStr, sIdx) => (
                        <li key={sIdx} className="text-xs text-slate-700 flex items-start space-x-2">
                          <span className="text-brand-600 font-bold mt-0.5">•</span>
                          <span>{secStr}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            {exam.selection_process || `The exam pattern and structure for ${exam.name} is conducted as per ${conductingBody} guidelines.`}
          </p>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
            <span className="font-bold text-slate-900 block">Standard Structure:</span>
            <p>Multiple stages including objective preliminary screening and subsequent descriptive / interview stages as outlined in the official notification.</p>
          </div>
        </div>
      ),
    },
    {
      id: 'marking',
      title: 'Marking Scheme',
      icon: Clock,
      iconColor: 'text-amber-600 bg-amber-50',
      content: (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
            <span className="text-2xl font-black text-emerald-600 block">+{positiveMarks} Marks</span>
            <h4 className="font-bold">Correct Answer</h4>
            <p className="text-xs text-emerald-800">Marks awarded for every verified correct response.</p>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 space-y-1">
            <span className="text-2xl font-black text-rose-600 block">{negativeMarksText}</span>
            <h4 className="font-bold">Incorrect Answer</h4>
            <p className="text-xs text-rose-800">
              {firstTier?.negative_marking === 0
                ? 'No negative marking penalty applied for incorrect attempts in this stage.'
                : 'Deducted for each incorrect response as per official marking rules.'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-950 space-y-1">
            <span className="text-2xl font-black text-slate-600 block">0 Marks</span>
            <h4 className="font-bold">Unattempted</h4>
            <p className="text-xs text-slate-600">No marks awarded or deducted for skipped questions.</p>
          </div>
        </div>
      ),
    },
    {
      id: 'subjects',
      title: 'Subjects & Syllabus Breakdown',
      icon: Layers,
      iconColor: 'text-purple-600 bg-purple-50',
      content: (
        <div className="space-y-4 text-xs sm:text-sm text-slate-700">
          <p>
            The official syllabus for <strong>{exam.name}</strong> is prescribed and regulated by <strong>{conductingBody}</strong>.
          </p>

          {exam.syllabus?.sections && exam.syllabus.sections.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {exam.syllabus.sections.map((sec, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center justify-between">
                    <span className="truncate">{sec.name}</span>
                    <span className="text-[10px] bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full font-bold shrink-0">
                      {sec.topics.length} Units
                    </span>
                  </h4>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {sec.topics.map((t, tidx) => (
                      <span key={tidx} className="px-2 py-0.5 text-[10px] bg-white border border-slate-200 rounded text-slate-600">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
              <span className="font-bold text-slate-900 block">Academic Syllabus Coverage:</span>
              <p>Topic-wise syllabus breakdowns and chapter PYQs are categorized under the respective examination stages and subjects shown on this hub.</p>
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'dates',
      title: 'Important Dates Timeline',
      icon: Calendar,
      iconColor: 'text-blue-600 bg-blue-50',
      content: (
        <div className="space-y-3">
          {exam.important_dates && exam.important_dates.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {exam.important_dates.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{item.event}</span>
                  <span className="font-extrabold text-brand-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                    {item.date}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Official examination calendar dates and notifications will appear here once released by {conductingBody}.
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'application',
      title: 'Application Process & Guidelines',
      icon: FileCheck,
      iconColor: 'text-indigo-600 bg-indigo-50',
      content: isNeet ? (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <ol className="list-decimal list-inside space-y-2 font-medium">
            <li><strong>Step 1 (Online Registration):</strong> Register on official portal <code>exams.nta.ac.in/NEET</code> with Email ID and Mobile number.</li>
            <li><strong>Step 2 (Application Form):</strong> Fill personal details, educational qualifications, exam center city preferences.</li>
            <li><strong>Step 3 (Document Upload):</strong> Upload recent passport photo, postcard photo, signature, and left-hand thumb impression.</li>
            <li><strong>Step 4 (Fee Payment):</strong> Pay the online application fee via Net Banking, Debit/Credit Card, or UPI.</li>
          </ol>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
            <span className="font-bold text-slate-900 block mb-1">Standard Application Fee Structure:</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-slate-600">
              <div><strong>General / NRI:</strong> ₹1,700</div>
              <div><strong>General-EWS / OBC-NCL:</strong> ₹1,600</div>
              <div><strong>SC / ST / PwBD / 3rd Gender:</strong> ₹1,000</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <ol className="list-decimal list-inside space-y-2 font-medium">
            <li><strong>Step 1 (Registration):</strong> Create candidate profile on the official web portal of {conductingBody} using active email and mobile number.</li>
            <li><strong>Step 2 (Application Form):</strong> Enter biographical information, educational qualifications, category details, and exam center choices.</li>
            <li><strong>Step 3 (Document Upload):</strong> Upload scanned copies of photograph, signature, educational certificates, and category documents per prescribed dimensions.</li>
            <li><strong>Step 4 (Fee Payment & Confirmation):</strong> Pay the online application fee through standard payment gateways and retain the acknowledgment receipt.</li>
          </ol>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600">
            <span className="font-bold text-slate-900 block mb-1">Application Fee & Category Concessions:</span>
            <p>Application fee structures and category fee waivers are determined according to the official notification published by {conductingBody}.</p>
          </div>
        </div>
      ),
    },
    {
      id: 'admit_card',
      title: 'Admit Card & Exam Day Protocol',
      icon: ShieldCheck,
      iconColor: 'text-teal-600 bg-teal-50',
      content: (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            The {exam.name} Admit Card / Hall Ticket is released prior to the examination on the official portal of {conductingBody}. Candidates must download and print the admit card along with mandatory identification.
          </p>
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-950 text-xs space-y-1.5">
            <h5 className="font-bold flex items-center gap-1">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Mandatory Documents at Examination Center</span>
            </h5>
            <ul className="list-disc list-inside space-y-1 text-amber-900 pl-1 font-medium">
              <li>Printed copy of the official Admit Card / Hall Ticket.</li>
              <li>Valid original Government Photo ID (Aadhaar Card / PAN Card / Voter ID / Passport / Driving License).</li>
              <li>Recent passport-size photographs matching the application form.</li>
              <li>Necessary stationery and permitted items as specified in the official exam day instructions.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'result',
      title: 'Result, Merit List & Selection Benchmarks',
      icon: Sparkles,
      iconColor: 'text-amber-600 bg-amber-50',
      content: (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            {conductingBody} evaluates candidate performances and declares stage-wise results and merit lists based on category cutoffs and aggregate score performance.
          </p>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
            <span className="font-bold text-slate-900 block">Merit Determination:</span>
            <p className="text-slate-600">
              Selection lists are published on the official portal. Candidates securing scores at or above the category-wise cutoff marks qualify for subsequent stages, document verification, and final recommendation.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'counselling',
      title: isNeet ? 'Counselling & Seat Allocation Process' : 'Final Selection & Service Allocation',
      icon: GraduationCap,
      iconColor: 'text-emerald-600 bg-emerald-50',
      content: isNeet ? (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            Seat allotment for MBBS, BDS, and AYUSH courses is conducted across two main streams:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 text-indigo-950 space-y-1.5">
              <h5 className="font-bold text-indigo-900">1. All India Quota (15% AIQ)</h5>
              <p className="leading-relaxed">
                Conducted by the Medical Counselling Committee (MCC) for 15% seats in Government Medical Colleges across India, 100% seats in AIIMS, JIPMER, Central & Deemed Universities, and ESIC institutes.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-emerald-950 space-y-1.5">
              <h5 className="font-bold text-emerald-900">2. State Quota (85% SQ)</h5>
              <p className="leading-relaxed">
                Conducted by respective State Admission Authorities (e.g. DME / KEA / CET) for 85% government college seats and 100% private medical college state seats based on state domicile rules.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p>
            Final appointment and cadre allocation for <strong>{exam.name}</strong> proceeds through document verification, medical fitness, and commission recommendation:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h5 className="font-bold text-slate-900">1. Document Verification (DV)</h5>
              <p className="text-slate-600 leading-relaxed">
                Verification of original academic certificates, category and reservation documents, age proof, and character credentials.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h5 className="font-bold text-slate-900">2. Service & Department Allocation</h5>
              <p className="text-slate-600 leading-relaxed">
                Post preferences and merit ranking determine final recommendation to respective government departments and administrative services.
              </p>
            </div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="exam-overview-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

      <div className="space-y-1">
        <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          <span>Official Information Bulletin</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {isNeet ? 'NEET UG Exam Overview & Guidelines' : `${exam.name} Overview`}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Everything about eligibility, pattern, marking scheme, syllabus units, and selection process.
        </p>
      </div>

      {/* Accordion List */}
      <div className="space-y-3">
        {sections.map((sec) => {
          const isOpen = activeAccordion === sec.id;
          const Icon = sec.icon;

          return (
            <div
              key={sec.id}
              className="clay-card rounded-3xl bg-white border border-slate-200/90 overflow-hidden transition-all duration-150"
            >
              <button
                type="button"
                onClick={() => toggleAccordion(sec.id)}
                className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 select-none hover:bg-slate-50/70 transition-colors"
                aria-expanded={isOpen}
              >
                <div className="flex items-center space-x-3.5">
                  <div className={`w-9 h-9 rounded-xl ${sec.iconColor} flex items-center justify-center shrink-0 border border-slate-200/60 shadow-2xs`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900">
                    {sec.title}
                  </h3>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
                    {isOpen ? 'Collapse' : 'Expand'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-600' : ''}`} />
                </div>
              </button>

              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
                  {sec.content}
                </div>
              )}
            </div>
          );
        })}
      </div>

    </section>
  );
};

export default ExamOverview;
