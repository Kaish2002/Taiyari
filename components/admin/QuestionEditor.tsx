'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Eye, 
  Edit3, 
  Sparkles, 
  Image as ImageIcon, 
  Check, 
  HelpCircle,
  AlertCircle,
  UploadCloud
} from 'lucide-react';
import { Question, Subject, Topic, Exam, QuestionOption, ExamSection, ExamTopic, ContentStatus } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ExamTaxonomySelector } from '@/components/admin/ExamTaxonomySelector';
import { AdminMediaLibraryClient } from '@/components/admin/AdminMediaLibraryClient';
import { getTaxonomyLineage } from '@/lib/taxonomy';

interface QuestionEditorProps {
  isOpen: boolean;
  onClose: () => void;
  question?: Question | null;
  onSave: (
    payload: any,
    options: { option_key: string; option_text: string; option_text_hi?: string | null; option_image: string | null }[]
  ) => Promise<void>;
  subjects: Subject[];
  topics: Topic[];
  exams: Exam[];
  defaultSubjectId?: string;
  defaultTopicId?: string;
  defaultExamId?: string;
  contextExam?: Exam | null;
  contextSection?: ExamSection | null;
  contextTopic?: ExamTopic | null;
}

export const QuestionEditor: React.FC<QuestionEditorProps> = ({
  isOpen,
  onClose,
  question,
  onSave,
  subjects,
  topics,
  exams,
  defaultSubjectId,
  defaultTopicId,
  defaultExamId,
  contextExam,
  contextSection,
  contextTopic,
}) => {
  const [previewTab, setPreviewTab] = useState<'edit' | 'preview'>('edit');
  const [activeLangTab, setActiveLangTab] = useState<'en' | 'hi'>('en');
  const [mediaPickerTarget, setMediaPickerTarget] = useState<'question' | 'explanation' | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showManualTaxonomy, setShowManualTaxonomy] = useState(false);

  // Form Fields - English
  const [formText, setFormText] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formOptionA, setFormOptionA] = useState('');
  const [formOptionB, setFormOptionB] = useState('');
  const [formOptionC, setFormOptionC] = useState('');
  const [formOptionD, setFormOptionD] = useState('');
  const [formOptionE, setFormOptionE] = useState('');
  const [formCorrectOption, setFormCorrectOption] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('A');
  const [formExplanation, setFormExplanation] = useState('');
  const [formExplanationImage, setFormExplanationImage] = useState('');

  // Form Fields - Hindi
  const [formTextHi, setFormTextHi] = useState('');
  const [formOptionAHi, setFormOptionAHi] = useState('');
  const [formOptionBHi, setFormOptionBHi] = useState('');
  const [formOptionCHi, setFormOptionCHi] = useState('');
  const [formOptionDHi, setFormOptionDHi] = useState('');
  const [formOptionEHi, setFormOptionEHi] = useState('');
  const [formExplanationHi, setFormExplanationHi] = useState('');

  // Taxonomy & Metadata
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formTopicId, setFormTopicId] = useState('');
  const [formExamId, setFormExamId] = useState('');
  const [formStageId, setFormStageId] = useState<string | null>(null);
  const [formSectionId, setFormSectionId] = useState<string | null>(null);
  const [formExamTopicId, setFormExamTopicId] = useState<string | null>(null);
  const [formSubtopicId, setFormSubtopicId] = useState<string | null>(null);
  const [isTaxonomyUnclassified, setIsTaxonomyUnclassified] = useState(false);
  const [formDifficulty, setFormDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [formYear, setFormYear] = useState<number>(2024);
  const [formShift, setFormShift] = useState('Shift 1');
  const [formMarks, setFormMarks] = useState(2.0);
  const [formNegMarks, setFormNegMarks] = useState(0.5);
  const [formIsPyq, setFormIsPyq] = useState(true);
  const [formStatus, setFormStatus] = useState<ContentStatus>('published');
  const [formSource, setFormSource] = useState('');

  useEffect(() => {
    setErrorMsg(null);
    if (question) {
      setFormText(question.question_text || '');
      setFormTextHi(question.question_text_hi || '');
      setFormImage(question.question_image || '');
      
      const optA = question.options?.find((o) => o.option_key === 'A')?.option_text || '';
      const optB = question.options?.find((o) => o.option_key === 'B')?.option_text || '';
      const optC = question.options?.find((o) => o.option_key === 'C')?.option_text || '';
      const optD = question.options?.find((o) => o.option_key === 'D')?.option_text || '';
      const optE = question.options?.find((o) => o.option_key === 'E')?.option_text || '';

      const optAHi = question.options?.find((o) => o.option_key === 'A')?.option_text_hi || '';
      const optBHi = question.options?.find((o) => o.option_key === 'B')?.option_text_hi || '';
      const optCHi = question.options?.find((o) => o.option_key === 'C')?.option_text_hi || '';
      const optDHi = question.options?.find((o) => o.option_key === 'D')?.option_text_hi || '';
      const optEHi = question.options?.find((o) => o.option_key === 'E')?.option_text_hi || '';

      setFormOptionA(optA);
      setFormOptionB(optB);
      setFormOptionC(optC);
      setFormOptionD(optD);
      setFormOptionE(optE);

      setFormOptionAHi(optAHi);
      setFormOptionBHi(optBHi);
      setFormOptionCHi(optCHi);
      setFormOptionDHi(optDHi);
      setFormOptionEHi(optEHi);

      setFormCorrectOption(question.correct_option || 'A');
      setFormExplanation(question.explanation || '');
      setFormExplanationHi(question.explanation_hi || '');
      setFormExplanationImage(question.explanation_image_path || '');

      setFormSubjectId(question.subject_id || defaultSubjectId || subjects[0]?.id || '');
      setFormTopicId(question.topic_id || defaultTopicId || '');
      setFormDifficulty(question.difficulty || 'medium');
      setFormYear(question.year || 2024);
      setFormShift(question.shift || 'Shift 1');
      setFormMarks(question.marks || 2.0);
      setFormNegMarks(question.negative_marks || 0.5);
      setFormIsPyq(question.is_pyq !== false);
      setFormStatus(question.status || 'published');
      setFormSource(question.source || '');

      if (question.section_id || question.exam_topic_id) {
        setIsTaxonomyUnclassified(false);
        getTaxonomyLineage(question.section_id, question.exam_topic_id).then((lineage) => {
          if (lineage) {
            setFormExamId(lineage.examId);
            setFormStageId(lineage.stageId);
            setFormSectionId(lineage.sectionId);
            setFormExamTopicId(lineage.topicId);
            setFormSubtopicId(lineage.subtopicId);
          } else {
            setFormExamId(question.exam_id || '');
            setFormStageId(null);
            setFormSectionId(question.section_id || null);
            setFormExamTopicId(question.exam_topic_id || null);
            setFormSubtopicId(null);
          }
        });
      } else {
        setIsTaxonomyUnclassified(true);
        setFormExamId(question.exam_id || defaultExamId || exams[0]?.id || '');
        setFormStageId(null);
        setFormSectionId(null);
        setFormExamTopicId(null);
        setFormSubtopicId(null);
      }
    } else {
      setFormText('');
      setFormTextHi('');
      setFormImage('');
      setFormExplanation('');
      setFormExplanationHi('');
      setFormExplanationImage('');
      setFormOptionA('');
      setFormOptionB('');
      setFormOptionC('');
      setFormOptionD('');
      setFormOptionE('');
      setFormOptionAHi('');
      setFormOptionBHi('');
      setFormOptionCHi('');
      setFormOptionDHi('');
      setFormOptionEHi('');
      setFormCorrectOption('A');
      setFormSubjectId(defaultSubjectId || subjects[0]?.id || '');
      setFormTopicId(defaultTopicId || '');
      setIsTaxonomyUnclassified(false);

      const resolvedExamId = contextExam?.id || defaultExamId || exams[0]?.id || '';
      const resolvedSectionId = contextSection?.id || null;
      const resolvedTopicId = contextTopic?.id || null;

      setFormExamId(resolvedExamId);
      setFormSectionId(resolvedSectionId);
      setFormExamTopicId(resolvedTopicId);
      setFormSubtopicId(null);
      setFormStageId(contextSection?.stage_id || null);

      if (contextSection) {
        const matchSub = subjects.find(
          (s) =>
            s.slug.toLowerCase() === contextSection.slug.toLowerCase() ||
            s.name.toLowerCase() === contextSection.name.toLowerCase()
        );
        if (matchSub) setFormSubjectId(matchSub.id);
      }

      if (contextTopic) {
        const matchTop = topics.find(
          (t) =>
            t.slug.toLowerCase() === contextTopic.slug.toLowerCase() ||
            t.name.toLowerCase() === contextTopic.name.toLowerCase()
        );
        if (matchTop) setFormTopicId(matchTop.id);
      }

      setFormDifficulty('medium');
      setFormYear(2024);
      setFormShift('Shift 1');
      setFormMarks(2.0);
      setFormNegMarks(0.5);
      setFormIsPyq(true);
      setFormStatus('published');
      setFormSource('');
      setShowManualTaxonomy(false);
    }
  }, [question, defaultSubjectId, defaultTopicId, defaultExamId, contextExam, contextSection, contextTopic, subjects, exams]);

  if (!isOpen) return null;

  const availableTopics = topics.filter((t) => !formSubjectId || t.subject_id === formSubjectId);

  /** Pictures on options come from an upload. The editor shows them and keeps them. */
  const optionImage = (key: string) => question?.options?.find((o) => o.option_key === key)?.option_image || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      if (!formText.trim()) {
        throw new Error('Please enter the question statement in English.');
      }
      const optionTexts = { A: formOptionA, B: formOptionB, C: formOptionC, D: formOptionD };
      if (Object.entries(optionTexts).some(([key, text]) => !text.trim() && !optionImage(key))) {
        throw new Error('Please enter text for all 4 options (A, B, C, and D) in English.');
      }

      const questionPayload: any = {
        question_text: formText.trim(),
        question_text_hi: formTextHi.trim() || null,
        question_image: formImage.trim() || null,
        explanation: formExplanation.trim(),
        explanation_hi: formExplanationHi.trim() || null,
        explanation_image_path: formExplanationImage.trim() || null,
        correct_option: formCorrectOption,
        difficulty: formDifficulty,
        section_id: formSectionId || null,
        exam_topic_id: formSubtopicId || formExamTopicId || null,
        subject_id: formSubjectId && formSubjectId !== '' ? formSubjectId : (subjects[0]?.id || null),
        topic_id: formTopicId && formTopicId !== '' ? formTopicId : null,
        exam_id: formExamId && formExamId !== '' ? formExamId : null,
        year: parseInt(String(formYear), 10) || 2024,
        shift: formShift || 'Shift 1',
        marks: Number(formMarks) || 2.0,
        negative_marks: Number(formNegMarks) || 0.5,
        is_pyq: formIsPyq,
        status: formStatus,
        source: formSource.trim() || null,
        updated_at: new Date().toISOString(),
      };

      const optionsList = [
        { option_key: 'A', option_text: formOptionA.trim(), option_text_hi: formOptionAHi.trim() || null, option_image: optionImage('A') },
        { option_key: 'B', option_text: formOptionB.trim(), option_text_hi: formOptionBHi.trim() || null, option_image: optionImage('B') },
        { option_key: 'C', option_text: formOptionC.trim(), option_text_hi: formOptionCHi.trim() || null, option_image: optionImage('C') },
        { option_key: 'D', option_text: formOptionD.trim(), option_text_hi: formOptionDHi.trim() || null, option_image: optionImage('D') },
      ];
      if (formOptionE.trim() || formOptionEHi.trim() || optionImage('E')) {
        optionsList.push({ option_key: 'E', option_text: formOptionE.trim(), option_text_hi: formOptionEHi.trim() || null, option_image: optionImage('E') });
      }

      await onSave(questionPayload, optionsList);
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to save question. Please check all fields.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-lg font-black text-slate-900">
                {question ? 'Edit Question Details' : 'Add New Question to Bank'}
              </h3>
              {question?.admin_code && (
                <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 font-black border border-indigo-200">
                  {question.admin_code}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              KaTeX inline math supported using $x^2 + y^2 = r^2$ syntax.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="bg-slate-100 p-1 rounded-xl flex text-xs font-bold">
              <button
                type="button"
                onClick={() => setPreviewTab('edit')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  previewTab === 'edit' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
                }`}
              >
                Editor
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('preview')}
                className={`px-3 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                  previewTab === 'preview' ? 'bg-white shadow-sm text-brand-600' : 'text-slate-500'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live Preview</span>
              </button>
            </div>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {previewTab === 'preview' ? (
          /* Live KaTeX Preview */
          <div className="space-y-4 p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <div className="text-[10px] font-extrabold uppercase text-brand-700">English Statement Preview</div>
            <div className="text-sm font-bold text-slate-900 leading-relaxed">
              <MathRenderer content={formText || 'Your question text will render here...'} />
            </div>

            {formTextHi && (
              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs">
                <div className="text-[10px] font-extrabold uppercase text-teal-700 mb-1">Hindi Statement Preview</div>
                <div className="text-sm font-medium text-teal-950 leading-relaxed">
                  <MathRenderer content={formTextHi} />
                </div>
              </div>
            )}

            {formImage && (
              <div className="max-w-xs rounded-xl overflow-hidden border border-slate-200">
                <img src={formImage} alt="Diagram preview" className="w-full bg-white max-h-48 object-contain" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              {['A', 'B', 'C', 'D'].map((key) => {
                const optText = key === 'A' ? formOptionA : key === 'B' ? formOptionB : key === 'C' ? formOptionC : formOptionD;
                const optTextHi = key === 'A' ? formOptionAHi : key === 'B' ? formOptionBHi : key === 'C' ? formOptionCHi : formOptionDHi;
                const isCorrect = formCorrectOption === key;
                return (
                  <div
                    key={key}
                    className={`p-3 rounded-xl border flex flex-col space-y-1 ${
                      isCorrect ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-950' : 'bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-start space-x-2">
                      <span className="font-extrabold">{key}:</span>
                      <div className="flex-1"><MathRenderer content={optText || `Option ${key}`} /></div>
                    </div>
                    {optTextHi && (
                      <div className="text-[11px] text-teal-800 font-normal pl-4">
                        <MathRenderer content={optTextHi} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
              <span className="font-extrabold text-slate-900 block">Step-by-Step Solution:</span>
              <MathRenderer content={formExplanation || 'Detailed step-by-step solution note.'} />
              {formExplanationHi && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="font-bold text-teal-700 text-[10px] uppercase block mb-0.5">हिंदी हल:</span>
                  <MathRenderer content={formExplanationHi} />
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Editor Form */
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Language Selection Sub-Tabs */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setActiveLangTab('en')}
                  className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center space-x-1.5 ${
                    activeLangTab === 'en'
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>🇬🇧 English (Primary)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLangTab('hi')}
                  className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center space-x-1.5 ${
                    activeLangTab === 'hi'
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                  }`}
                >
                  <span>🇮🇳 हिंदी (Hindi Translation)</span>
                  {formTextHi && <span className="w-2 h-2 rounded-full bg-emerald-400"></span>}
                </button>
              </div>

              <span className="text-[11px] font-medium text-slate-400 italic">
                {activeLangTab === 'en' ? 'English content is mandatory' : 'Hindi fields are optional (fallback to English)'}
              </span>
            </div>

            {/* Question Statement Tabbed */}
            {activeLangTab === 'en' ? (
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Question Statement * (English — supports $math$)
                </label>
                <textarea
                  required
                  rows={3}
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  placeholder="e.g. Find the roots of the quadratic equation $ax^2 + bx + c = 0$."
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-brand-500"
                />
              </div>
            ) : (
              <div>
                <label className="block font-bold text-teal-800 uppercase mb-1">
                  Question Statement (Hindi — हिंदी प्रश्न)
                </label>
                <textarea
                  rows={3}
                  value={formTextHi}
                  onChange={(e) => setFormTextHi(e.target.value)}
                  placeholder="उदा. द्विघात समीकरण $ax^2 + bx + c = 0$ के मूल ज्ञात कीजिए।"
                  className="w-full p-3 rounded-xl border border-teal-200 bg-teal-50/40 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-teal-500"
                />
              </div>
            )}

            {/* Diagram URL with Media Library picker */}
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">
                Question Diagram URL (Optional)
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="url"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => setMediaPickerTarget('question')}
                  className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0 flex items-center space-x-1.5 border border-slate-300"
                >
                  <ImageIcon className="w-4 h-4 text-brand-600" />
                  <span>Media Library</span>
                </button>
              </div>
            </div>

            {/* Exam Taxonomy Classification */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block font-black text-slate-800 uppercase text-[11px] tracking-wider">
                  Taxonomy Context *
                </label>
                {isTaxonomyUnclassified && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                    Not classified in new taxonomy
                  </span>
                )}
              </div>

              {contextExam && contextSection && !showManualTaxonomy ? (
                <div className="flex items-center flex-wrap gap-2 text-xs font-bold text-slate-800 bg-white p-3 rounded-xl border border-slate-200">
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-900 font-black">
                    {contextExam.name}
                  </span>
                  <span className="text-slate-400">→</span>
                  <span className="px-2 py-0.5 rounded-lg bg-brand-50 text-brand-800 border border-brand-200 font-black">
                    {contextSection.name}
                  </span>
                  {contextTopic ? (
                    <>
                      <span className="text-slate-400">→</span>
                      <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-black">
                        {contextTopic.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-slate-400">→</span>
                      <span className="text-slate-400 italic text-[11px] font-medium">All Topics</span>
                    </>
                  )}
                </div>
              ) : (
                <ExamTaxonomySelector
                  exams={exams}
                  selectedExamId={formExamId}
                  selectedStageId={formStageId}
                  selectedSectionId={formSectionId}
                  selectedTopicId={formExamTopicId}
                  selectedSubtopicId={formSubtopicId}
                  allowEntireSection={true}
                  onChange={(vals) => {
                    setFormExamId(vals.examId);
                    setFormStageId(vals.stageId);
                    setFormSectionId(vals.sectionId);
                    setFormExamTopicId(vals.topicId);
                    setFormSubtopicId(vals.subtopicId);
                    if (vals.sectionId) {
                      setIsTaxonomyUnclassified(false);
                    }
                  }}
                />
              )}
            </div>

            {/* Options */}
            <div className="space-y-2 pt-1">
              <label className="block font-bold text-slate-700 uppercase">
                Multiple Choice Options {activeLangTab === 'en' ? '* (English)' : '(Hindi)'}
              </label>

              {activeLangTab === 'en' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">A</span>
                      <span className="font-bold text-slate-600">Option A *</span>
                    </div>
                    <input
                      type="text"
                      required={!optionImage('A')}
                      value={formOptionA}
                      onChange={(e) => setFormOptionA(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                    />
                    {optionImage('A') && <img src={optionImage('A')!} alt="Picture of option A" className="mt-2 max-h-24 rounded-lg border border-slate-200 bg-white object-contain" />}
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">B</span>
                      <span className="font-bold text-slate-600">Option B *</span>
                    </div>
                    <input
                      type="text"
                      required={!optionImage('B')}
                      value={formOptionB}
                      onChange={(e) => setFormOptionB(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                    />
                    {optionImage('B') && <img src={optionImage('B')!} alt="Picture of option B" className="mt-2 max-h-24 rounded-lg border border-slate-200 bg-white object-contain" />}
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">C</span>
                      <span className="font-bold text-slate-600">Option C *</span>
                    </div>
                    <input
                      type="text"
                      required={!optionImage('C')}
                      value={formOptionC}
                      onChange={(e) => setFormOptionC(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                    />
                    {optionImage('C') && <img src={optionImage('C')!} alt="Picture of option C" className="mt-2 max-h-24 rounded-lg border border-slate-200 bg-white object-contain" />}
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">D</span>
                      <span className="font-bold text-slate-600">Option D *</span>
                    </div>
                    <input
                      type="text"
                      required={!optionImage('D')}
                      value={formOptionD}
                      onChange={(e) => setFormOptionD(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                    />
                    {optionImage('D') && <img src={optionImage('D')!} alt="Picture of option D" className="mt-2 max-h-24 rounded-lg border border-slate-200 bg-white object-contain" />}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-teal-200 text-teal-800 flex items-center justify-center font-bold text-[10px]">A</span>
                      <span className="font-bold text-teal-800">विकल्प A (Option A Hindi)</span>
                    </div>
                    <input
                      type="text"
                      value={formOptionAHi}
                      onChange={(e) => setFormOptionAHi(e.target.value)}
                      placeholder="विकल्प A..."
                      className="w-full p-2 rounded-xl border border-teal-200 bg-teal-50/30"
                    />
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-teal-200 text-teal-800 flex items-center justify-center font-bold text-[10px]">B</span>
                      <span className="font-bold text-teal-800">विकल्प B (Option B Hindi)</span>
                    </div>
                    <input
                      type="text"
                      value={formOptionBHi}
                      onChange={(e) => setFormOptionBHi(e.target.value)}
                      placeholder="विकल्प B..."
                      className="w-full p-2 rounded-xl border border-teal-200 bg-teal-50/30"
                    />
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-teal-200 text-teal-800 flex items-center justify-center font-bold text-[10px]">C</span>
                      <span className="font-bold text-teal-800">विकल्प C (Option C Hindi)</span>
                    </div>
                    <input
                      type="text"
                      value={formOptionCHi}
                      onChange={(e) => setFormOptionCHi(e.target.value)}
                      placeholder="विकल्प C..."
                      className="w-full p-2 rounded-xl border border-teal-200 bg-teal-50/30"
                    />
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-teal-200 text-teal-800 flex items-center justify-center font-bold text-[10px]">D</span>
                      <span className="font-bold text-teal-800">विकल्प D (Option D Hindi)</span>
                    </div>
                    <input
                      type="text"
                      value={formOptionDHi}
                      onChange={(e) => setFormOptionDHi(e.target.value)}
                      placeholder="विकल्प D..."
                      className="w-full p-2 rounded-xl border border-teal-200 bg-teal-50/30"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Correct Answer & Difficulty */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block font-bold text-emerald-800 uppercase mb-1">
                  Correct Answer Key *
                </label>
                <select
                  value={formCorrectOption}
                  onChange={(e) => setFormCorrectOption(e.target.value as 'A' | 'B' | 'C' | 'D' | 'E')}
                  className="w-full p-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-950 font-black"
                >
                  <option value="A">Option A</option>
                  <option value="B">Option B</option>
                  <option value="C">Option C</option>
                  <option value="D">Option D</option>
                  {formOptionE && <option value="E">Option E</option>}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Difficulty Level</label>
                <select
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Source / Attribution</label>
                <input
                  type="text"
                  value={formSource}
                  onChange={(e) => setFormSource(e.target.value)}
                  placeholder="e.g. NCERT Exemplar"
                  className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                />
              </div>
            </div>

            {/* Solution / Explanation Tabbed */}
            {activeLangTab === 'en' ? (
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Detailed Solution & Explanation * (English)
                </label>
                <textarea
                  required
                  rows={3}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Step-by-step logic, concepts, and formulas applied..."
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
            ) : (
              <div>
                <label className="block font-bold text-teal-800 uppercase mb-1">
                  Detailed Solution & Explanation (Hindi — विस्तृत हल)
                </label>
                <textarea
                  rows={3}
                  value={formExplanationHi}
                  onChange={(e) => setFormExplanationHi(e.target.value)}
                  placeholder="चरणबद्ध व्याख्या और सूत्र विश्लेषण..."
                  className="w-full p-3 rounded-xl border border-teal-200 bg-teal-50/40"
                />
              </div>
            )}

            {/* Explanation Image URL */}
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">
                Explanation Image URL (Optional)
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="url"
                  value={formExplanationImage}
                  onChange={(e) => setFormExplanationImage(e.target.value)}
                  placeholder="https://... (Diagram for solution)"
                  className="flex-1 p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => setMediaPickerTarget('explanation')}
                  className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0 flex items-center space-x-1.5 border border-slate-300"
                >
                  <ImageIcon className="w-4 h-4 text-brand-600" />
                  <span>Media Library</span>
                </button>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-500/20 flex items-center space-x-1.5"
              >
                {saving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{question ? 'Update Question' : 'Save to Question Bank'}</span>
                  </>
                )}
              </button>
            </div>

          </form>
        )}

        {/* Media Library Picker Modal */}
        {mediaPickerTarget && (
          <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[85vh] overflow-y-auto p-6 relative shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h4 className="text-base font-black text-slate-900">
                  Select {mediaPickerTarget === 'question' ? 'Question Diagram' : 'Explanation Image'} from Media Library
                </h4>
                <button
                  type="button"
                  onClick={() => setMediaPickerTarget(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <AdminMediaLibraryClient
                isPickerMode={true}
                onSelectAsset={(url) => {
                  if (mediaPickerTarget === 'question') {
                    setFormImage(url);
                  } else {
                    setFormExplanationImage(url);
                  }
                  setMediaPickerTarget(null);
                }}
                onClose={() => setMediaPickerTarget(null)}
              />
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default QuestionEditor;
