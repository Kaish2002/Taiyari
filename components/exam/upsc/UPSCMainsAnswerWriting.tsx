'use client';

import React, { useState } from 'react';
import { 
  FileEdit, 
  CheckCircle2, 
  HelpCircle, 
  Sparkles, 
  Send, 
  RotateCcw, 
  Clock, 
  Award,
  Layers,
  Eye,
  EyeOff
} from 'lucide-react';

export const UPSCMainsAnswerWriting: React.FC = () => {
  const [activeQuestionId, setActiveQuestionId] = useState<string>('q1');
  const [userAnswerText, setUserAnswerText] = useState<string>('');
  const [isModelAnswerRevealed, setIsModelAnswerRevealed] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const mainsQuestions = [
    {
      id: 'q1',
      paper: 'GS Paper II',
      subject: 'Polity & Governance',
      marks: 10,
      word_limit: 150,
      suggested_time: '7 Minutes',
      question: '"The office of the Governor in Indian States has often been at the center of center-state frictions." Critically analyze the constitutional safeguards, discretionary powers, and key recommendations of the Sarkaria and Punchhi commissions in this regard.',
      context: 'Frequent disputes regarding assent to state bills under Article 200, appointment of Chief Ministers in hung assemblies, and reporting under Article 356.',
      modelAnswer: {
        intro: 'The Governor occupies a dual constitutional position: Constitutional Head of State under Article 153 and vital link between the Union and the State. However, exercise of discretionary powers under Article 163 has led to federal frictions.',
        body: [
          '1. Key Flashpoints: Discretionary power in reserving state bills for Presidential assent (Article 200/201), recommendation of President’s Rule (Article 356 - S.R. Bommai guidelines), and appointment of CM in fractured mandates (Rameshwar Prasad case).',
          '2. Sarkaria Commission (1988) Recommendations: Governor should be an eminent person from outside the state, not actively involved in politics in recent past, and consulted with the Chief Minister prior to appointment.',
          '3. Punchhi Commission (2010) Reforms: Provide fixed 5-year tenure with removal procedure akin to impeachment by state legislature; time-bound decision (within 6 months) on bills under Article 200.'
        ],
        conclusion: 'The Governor must act as an impartial constitutional umpire and "guide, philosopher, and friend" rather than an agent of the Union government, fostering cooperative federalism as envisioned by Dr. B.R. Ambedkar.'
      },
      rubrics: [
        'Definition of constitutional role under Art 153 & 163',
        'Identification of key friction areas (Bills assent, Hung assembly)',
        'Explicit citation of Sarkaria and Punchhi commission reports',
        'Balanced, constructive Way Forward rooted in constitutionalism'
      ]
    },
    {
      id: 'q2',
      paper: 'GS Paper IV',
      subject: 'Ethics & Case Study',
      marks: 15,
      word_limit: 250,
      suggested_time: '12 Minutes',
      question: 'You are appointed as the District Magistrate of an aspirational district. A massive public infrastructure project is underway that will generate 5,000 local jobs. However, environmental activists and local indigenous tribal communities allege that the project violates the Forest Rights Act (FRA, 2006) and will submerge sacred tribal groves. Protests are escalating. As DM, identify the ethical dilemmas and discuss your course of action.',
      context: 'Balancing economic development & livelihood generation with ecological preservation and statutory tribal rights.',
      modelAnswer: {
        intro: 'The situation presents a classic administrative dilemma between utilitarian economic development and rights-based environmental justice under the Forest Rights Act, 2006.',
        body: [
          '1. Ethical Dilemmas: Economic Development (teleological) vs Tribal Ecological Rights (deontological); Rule of Law vs Pressure from corporate/political stakeholders; Short-term job creation vs Permanent loss of bio-cultural heritage.',
          '2. Stakeholder Mapping: Indigenous tribal communities, local unemployed youth, project concessionaire, Gram Sabha, and District Administration.',
          '3. Action Plan: a) Immediate moratorium on contentious construction activities to de-escalate tensions; b) Convene a transparent Gram Sabha under FRA Section 4(e) with video recording and independent observers; c) Constitute an Expert Committee (anthropologists, environmentalists, tribal elders) to evaluate project alignment modifications to bypass sacred groves; d) Ensure lawful compensatory mitigation and benefit-sharing.'
        ],
        conclusion: 'True sustainable development respects constitutional morality, procedural justice, and participatory democracy, fulfilling the constitutional pledge under Article 21 and the 5th Schedule.'
      },
      rubrics: [
        'Identification of ethical dilemmas (Utilitarianism vs Deontology)',
        'Clear stakeholder mapping',
        'Rule of Law (FRA 2006, PESA 1996, Art 21)',
        'Practical, empathetic, multi-pronged administrative resolution'
      ]
    }
  ];

  const currentQ = mainsQuestions.find((q) => q.id === activeQuestionId) || mainsQuestions[0];
  const wordCount = userAnswerText.trim() ? userAnswerText.trim().split(/\s+/).length : 0;

  const handleSubmitAnswer = () => {
    setIsSubmitted(true);
    setIsModelAnswerRevealed(true);
  };

  const handleReset = () => {
    setUserAnswerText('');
    setIsSubmitted(false);
    setIsModelAnswerRevealed(false);
  };

  return (
    <section id="answer-writing-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <FileEdit className="w-3.5 h-3.5 text-indigo-600" />
              Daily Answer Writing (DAW)
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            UPSC Mains Answer Writing & Evaluation
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Practice structured answer writing with real word limits, timer countdowns, and self-evaluation rubrics.
          </p>
        </div>

        {/* Question Selector Switch */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => { setActiveQuestionId('q1'); handleReset(); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeQuestionId === 'q1' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Q1: GS 2 (10M / 150W)
          </button>
          <button
            onClick={() => { setActiveQuestionId('q2'); handleReset(); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeQuestionId === 'q2' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Q2: GS 4 Ethics (15M / 250W)
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Question Prompt & Answer Drafting Area (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Question Banner */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">
                {currentQ.paper} • {currentQ.subject}
              </span>
              <div className="flex items-center gap-3 font-semibold text-slate-600">
                <span>🎯 {currentQ.marks} Marks</span>
                <span>⏱️ {currentQ.suggested_time}</span>
                <span>📝 {currentQ.word_limit} Words Limit</span>
              </div>
            </div>

            <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed pt-1">
              {currentQ.question}
            </p>

            <p className="text-[11px] text-slate-500 italic">
              <strong>Context:</strong> {currentQ.context}
            </p>
          </div>

          {/* Interactive Drafting Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-slate-700">
                Draft Your Answer:
              </label>
              <div className="flex items-center gap-2">
                <span className={`font-bold ${wordCount > currentQ.word_limit ? 'text-rose-600' : 'text-slate-600'}`}>
                  Words: {wordCount} / {currentQ.word_limit}
                </span>
                {wordCount > currentQ.word_limit && (
                  <span className="text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.2 rounded font-bold">
                    Over limit
                  </span>
                )}
              </div>
            </div>

            <textarea
              value={userAnswerText}
              onChange={(e) => setUserAnswerText(e.target.value)}
              placeholder="Structure your answer with:
1. Introduction (Define core concept / constitutional article / context)
2. Body Points (Subheadings, 3-4 multi-dimensional dimensions, committee reports)
3. Conclusion (Balanced, forward-looking constitutional synthesis)..."
              rows={8}
              className="w-full p-4 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs sm:text-sm font-normal leading-relaxed text-slate-800 bg-slate-50/30"
            />

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={handleReset}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Draft</span>
              </button>

              <button
                onClick={handleSubmitAnswer}
                className="py-2 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit & View Model Evaluation</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Model Framework & Self-Evaluation Rubrics (5 Cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Topper Evaluation Rubrics
              </span>
              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                UPSC Standard
              </span>
            </div>

            {/* Rubrics Checklist */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Score Maximization Checklist:
              </span>
              {currentQ.rubrics.map((r, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{r}</span>
                </div>
              ))}
            </div>

            {/* Model Answer Drawer */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900">
                  Model Answer Framework
                </span>
                <button
                  onClick={() => setIsModelAnswerRevealed(!isModelAnswerRevealed)}
                  className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                >
                  {isModelAnswerRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{isModelAnswerRevealed ? 'Hide' : 'Reveal Blueprint'}</span>
                </button>
              </div>

              {isModelAnswerRevealed ? (
                <div className="space-y-2.5 text-xs text-slate-700 p-3.5 rounded-xl bg-white border border-indigo-200 animate-in fade-in duration-150 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
                  <div>
                    <strong className="text-indigo-900 block font-bold text-[11px]">1. Introduction:</strong>
                    <p className="text-slate-600 leading-relaxed mt-0.5">{currentQ.modelAnswer.intro}</p>
                  </div>
                  <div>
                    <strong className="text-indigo-900 block font-bold text-[11px]">2. Body Dimensions:</strong>
                    <ul className="space-y-1 mt-0.5 pl-1 text-slate-600">
                      {currentQ.modelAnswer.body.map((b, i) => (
                        <li key={i} className="leading-relaxed">{b}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <strong className="text-indigo-900 block font-bold text-[11px]">3. Way Forward / Conclusion:</strong>
                    <p className="text-slate-600 leading-relaxed mt-0.5">{currentQ.modelAnswer.conclusion}</p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-100/80 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                  Click &ldquo;Reveal Blueprint&rdquo; or submit your draft to view the model structure.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

export default UPSCMainsAnswerWriting;
