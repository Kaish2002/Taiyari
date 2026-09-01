'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Exam, ExamStage, ExamSection, ExamTopic } from '@/lib/types';
import { 
  getExamStages, 
  getExamSections, 
  getExamTopics, 
  getExamTopicChildren 
} from '@/lib/taxonomy';
import { Loader2 } from 'lucide-react';

export interface TaxonomySelectionValues {
  examId: string;
  stageId: string | null;
  sectionId: string | null;
  topicId: string | null;
  subtopicId: string | null;
  effectiveTopicId: string | null; // Most specific topic ID: subtopicId || topicId
  exam?: Exam;
  stage?: ExamStage | null;
  section?: ExamSection | null;
  topic?: ExamTopic | null;
  subtopic?: ExamTopic | null;
}

interface ExamTaxonomySelectorProps {
  exams: Exam[];
  selectedExamId?: string;
  selectedStageId?: string | null;
  selectedSectionId?: string | null;
  selectedTopicId?: string | null;
  selectedSubtopicId?: string | null;
  onChange: (values: TaxonomySelectionValues) => void;
  allowEntireSection?: boolean; // If true, "Entire Section" is an option under Topic
  allowAllExams?: boolean;      // For filters, e.g. "All Exams"
  disabled?: boolean;
  className?: string;
  layout?: 'grid' | 'stacked';
  showSubtopics?: boolean;
}

export const ExamTaxonomySelector: React.FC<ExamTaxonomySelectorProps> = ({
  exams,
  selectedExamId = '',
  selectedStageId = null,
  selectedSectionId = null,
  selectedTopicId = null,
  selectedSubtopicId = null,
  onChange,
  allowEntireSection = true,
  allowAllExams = false,
  disabled = false,
  className = '',
  layout = 'grid',
  showSubtopics = true,
}) => {
  // Current selections
  const [examId, setExamId] = useState<string>(selectedExamId);
  const [stageId, setStageId] = useState<string | null>(selectedStageId);
  const [sectionId, setSectionId] = useState<string | null>(selectedSectionId);
  const [topicId, setTopicId] = useState<string | null>(selectedTopicId);
  const [subtopicId, setSubtopicId] = useState<string | null>(selectedSubtopicId);

  // Available options
  const [stages, setStages] = useState<ExamStage[]>([]);
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [topics, setTopics] = useState<ExamTopic[]>([]);
  const [subtopics, setSubtopics] = useState<ExamTopic[]>([]);

  // Loading states
  const [loadingStages, setLoadingStages] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [loadingSubtopics, setLoadingSubtopics] = useState(false);

  // Prevent circular update loops during external prop sync
  const isInternalChange = useRef(false);

  // Sync internal state when external props change (e.g. opening edit modal)
  useEffect(() => {
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    setExamId(selectedExamId || '');
    setStageId(selectedStageId || null);
    setSectionId(selectedSectionId || null);
    setTopicId(selectedTopicId || null);
    setSubtopicId(selectedSubtopicId || null);
  }, [selectedExamId, selectedStageId, selectedSectionId, selectedTopicId, selectedSubtopicId]);

  // When Exam changes -> Fetch stages & sections
  useEffect(() => {
    let isCancelled = false;

    async function loadExamTaxonomy() {
      if (!examId) {
        setStages([]);
        setSections([]);
        setTopics([]);
        setSubtopics([]);
        return;
      }

      setLoadingStages(true);
      const fetchedStages = await getExamStages(examId);
      if (isCancelled) return;
      setStages(fetchedStages);
      setLoadingStages(false);

      if (fetchedStages.length === 0) {
        // Single-tier exam (e.g. NEET UG): fetch sections directly with stage_id = null
        setLoadingSections(true);
        const fetchedSections = await getExamSections(examId, null);
        if (isCancelled) return;
        setSections(fetchedSections);
        setLoadingSections(false);
      } else if (stageId) {
        // Multi-tier exam with pre-selected stage
        setLoadingSections(true);
        const fetchedSections = await getExamSections(examId, stageId);
        if (isCancelled) return;
        setSections(fetchedSections);
        setLoadingSections(false);
      } else {
        // Multi-tier exam with no stage selected yet
        setSections([]);
      }
    }

    loadExamTaxonomy();
    return () => {
      isCancelled = true;
    };
  }, [examId, stageId]);

  // When Stage changes in a multi-stage exam -> fetch corresponding sections
  const handleStageChange = async (newStageId: string | null) => {
    isInternalChange.current = true;
    setStageId(newStageId);
    setSectionId(null);
    setTopicId(null);
    setSubtopicId(null);
    setTopics([]);
    setSubtopics([]);

    if (examId && newStageId) {
      setLoadingSections(true);
      const fetchedSections = await getExamSections(examId, newStageId);
      setSections(fetchedSections);
      setLoadingSections(false);
    } else {
      setSections([]);
    }

    notifyChange(examId, newStageId, null, null, null);
  };

  // When Section changes -> fetch root topics
  useEffect(() => {
    let isCancelled = false;

    async function loadTopics() {
      if (!sectionId) {
        setTopics([]);
        setSubtopics([]);
        return;
      }

      setLoadingTopics(true);
      const fetchedTopics = await getExamTopics(sectionId, null);
      if (isCancelled) return;
      setTopics(fetchedTopics);
      setLoadingTopics(false);
    }

    loadTopics();
    return () => {
      isCancelled = true;
    };
  }, [sectionId]);

  // When Topic changes -> fetch subtopics
  useEffect(() => {
    let isCancelled = false;

    async function loadSubtopics() {
      if (!topicId || !showSubtopics) {
        setSubtopics([]);
        return;
      }

      setLoadingSubtopics(true);
      const fetchedSubtopics = await getExamTopicChildren(topicId);
      if (isCancelled) return;
      setSubtopics(fetchedSubtopics);
      setLoadingSubtopics(false);
    }

    loadSubtopics();
    return () => {
      isCancelled = true;
    };
  }, [topicId, showSubtopics]);

  const notifyChange = (
    nextExamId: string,
    nextStageId: string | null,
    nextSectionId: string | null,
    nextTopicId: string | null,
    nextSubtopicId: string | null
  ) => {
    const currentExam = exams.find((e) => e.id === nextExamId);
    const currentStage = stages.find((s) => s.id === nextStageId) || null;
    const currentSection = sections.find((sec) => sec.id === nextSectionId) || null;
    const currentTopic = topics.find((t) => t.id === nextTopicId) || null;
    const currentSubtopic = subtopics.find((st) => st.id === nextSubtopicId) || null;

    const effectiveTopicId = nextSubtopicId || nextTopicId || null;

    onChange({
      examId: nextExamId,
      stageId: nextStageId,
      sectionId: nextSectionId,
      topicId: nextTopicId,
      subtopicId: nextSubtopicId,
      effectiveTopicId,
      exam: currentExam,
      stage: currentStage,
      section: currentSection,
      topic: currentTopic,
      subtopic: currentSubtopic,
    });
  };

  const handleExamChange = async (newExamId: string) => {
    isInternalChange.current = true;
    setExamId(newExamId);
    setStageId(null);
    setSectionId(null);
    setTopicId(null);
    setSubtopicId(null);
    setStages([]);
    setSections([]);
    setTopics([]);
    setSubtopics([]);

    notifyChange(newExamId, null, null, null, null);
  };

  const handleSectionChange = (newSectionId: string | null) => {
    isInternalChange.current = true;
    setSectionId(newSectionId);
    setTopicId(null);
    setSubtopicId(null);
    setTopics([]);
    setSubtopics([]);

    notifyChange(examId, stageId, newSectionId, null, null);
  };

  const handleTopicChange = (newTopicId: string | null) => {
    isInternalChange.current = true;
    setTopicId(newTopicId);
    setSubtopicId(null);
    setSubtopics([]);

    notifyChange(examId, stageId, sectionId, newTopicId, null);
  };

  const handleSubtopicChange = (newSubtopicId: string | null) => {
    isInternalChange.current = true;
    setSubtopicId(newSubtopicId);

    notifyChange(examId, stageId, sectionId, topicId, newSubtopicId);
  };

  const hasStages = stages.length > 0;
  const gridClasses = layout === 'grid' 
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3'
    : 'space-y-3';

  return (
    <div className={`space-y-3 text-xs ${className}`}>
      <div className={gridClasses}>
        {/* 1. Exam Selector */}
        <div>
          <label className="block font-bold text-slate-700 uppercase mb-1">
            Target Exam *
          </label>
          <select
            value={examId}
            disabled={disabled}
            onChange={(e) => handleExamChange(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all disabled:opacity-50"
          >
            {allowAllExams && <option value="">All Examinations</option>}
            {!allowAllExams && <option value="">Select Target Exam...</option>}
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Stage Selector (Conditional: ONLY displayed when stages exist) */}
        {hasStages && (
          <div>
            <label className="block font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
              <span>Stage / Tier / Paper *</span>
              {loadingStages && <Loader2 className="w-3 h-3 animate-spin text-brand-600" />}
            </label>
            <select
              value={stageId || ''}
              disabled={disabled || !examId || loadingStages}
              onChange={(e) => handleStageChange(e.target.value || null)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all disabled:opacity-50"
            >
              <option value="">Select Examination Stage...</option>
              {stages.map((stg) => (
                <option key={stg.id} value={stg.id}>
                  {stg.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 3. Section / Subject Selector */}
        <div>
          <label className="block font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
            <span>Section / Subject *</span>
            {loadingSections && <Loader2 className="w-3 h-3 animate-spin text-brand-600" />}
          </label>
          <select
            value={sectionId || ''}
            disabled={disabled || (!examId) || (hasStages && !stageId) || loadingSections}
            onChange={(e) => handleSectionChange(e.target.value || null)}
            className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all disabled:opacity-50"
          >
            <option value="">
              {!examId
                ? 'Select Exam First'
                : hasStages && !stageId
                ? 'Select Stage First'
                : loadingSections
                ? 'Loading sections...'
                : sections.length === 0
                ? 'No sections available'
                : 'Select Section / Subject...'}
            </option>
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Topic / Chapter Selector */}
        <div>
          <label className="block font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
            <span>Topic / Chapter</span>
            {loadingTopics && <Loader2 className="w-3 h-3 animate-spin text-brand-600" />}
          </label>
          <select
            value={topicId || ''}
            disabled={disabled || !sectionId || loadingTopics}
            onChange={(e) => handleTopicChange(e.target.value || null)}
            className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all disabled:opacity-50"
          >
            <option value="">
              {!sectionId
                ? 'Select Section First'
                : loadingTopics
                ? 'Loading topics...'
                : allowEntireSection
                ? 'Entire Section (Section-Wide)'
                : 'Select Topic / Chapter...'}
            </option>
            {topics.map((top) => (
              <option key={top.id} value={top.id}>
                {top.name}
              </option>
            ))}
          </select>
        </div>

        {/* 5. Subtopic Selector (Optional: only displayed if subtopics exist) */}
        {showSubtopics && subtopics.length > 0 && (
          <div>
            <label className="block font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
              <span>Subtopic (Optional)</span>
              {loadingSubtopics && <Loader2 className="w-3 h-3 animate-spin text-brand-600" />}
            </label>
            <select
              value={subtopicId || ''}
              disabled={disabled || !topicId || loadingSubtopics}
              onChange={(e) => handleSubtopicChange(e.target.value || null)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all disabled:opacity-50"
            >
              <option value="">All Topics in Chapter</option>
              {subtopics.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
