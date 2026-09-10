'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  GraduationCap, 
  BookOpen, 
  Layers, 
  Search, 
  ArrowRight, 
  Sparkles, 
  ChevronRight, 
  Check, 
  Clock, 
  AlertCircle,
  HelpCircle,
  FolderPlus
} from 'lucide-react';
import { Exam, ExamSection, ExamTopic } from '@/lib/types';
import { getExamSections, getExamTopics } from '@/lib/taxonomy';
import { 
  getLastUsedTaxonomyContext, 
  saveLastUsedTaxonomyContext, 
  LastUsedTaxonomyContext 
} from './TaxonomyContextTypes';

interface TaxonomyStepSelectorProps {
  exams: Exam[];
  selectedExamId?: string;
  selectedSectionId?: string;
  selectedTopicId?: string | null;
  onSelect: (selection: {
    exam: Exam;
    section: ExamSection;
    topic: ExamTopic | null;
  }) => void;
  title?: string;
  subtitle?: string;
  allowAllTopics?: boolean;
}

export const TaxonomyStepSelector: React.FC<TaxonomyStepSelectorProps> = ({
  exams,
  selectedExamId,
  selectedSectionId,
  selectedTopicId,
  onSelect,
  title = 'Select Examination & Subject',
  subtitle = 'Establish the content context. All questions, practice sets, and mock tests inherit this taxonomy.',
  allowAllTopics = true,
}) => {
  // Navigation step: 1 = Exam, 2 = Subject, 3 = Topic
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Selected entities
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [activeSection, setActiveSection] = useState<ExamSection | null>(null);
  const [activeTopic, setActiveTopic] = useState<ExamTopic | null>(null);

  // Available lists for steps
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [topics, setTopics] = useState<ExamTopic[]>([]);
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);

  // Search filter inside lists
  const [searchQuery, setSearchQuery] = useState('');

  // Last used context from storage
  const [lastContext, setLastContext] = useState<LastUsedTaxonomyContext | null>(null);

  useEffect(() => {
    setLastContext(getLastUsedTaxonomyContext());
  }, []);

  // Pre-sync if initial values provided
  useEffect(() => {
    if (selectedExamId) {
      const foundExam = exams.find((e) => e.id === selectedExamId);
      if (foundExam) {
        setActiveExam(foundExam);
        loadSectionsForExam(foundExam.id).then((loadedSections) => {
          if (selectedSectionId) {
            const foundSec = loadedSections.find((s) => s.id === selectedSectionId);
            if (foundSec) {
              setActiveSection(foundSec);
              loadTopicsForSection(foundSec.id).then((loadedTopics) => {
                if (selectedTopicId) {
                  const foundTop = loadedTopics.find((t) => t.id === selectedTopicId);
                  setActiveTopic(foundTop || null);
                }
              });
            } else {
              setCurrentStep(2);
            }
          } else {
            setCurrentStep(2);
          }
        });
      }
    }
  }, [selectedExamId, selectedSectionId, selectedTopicId, exams]);

  // Load sections when an exam is clicked
  const loadSectionsForExam = async (examId: string): Promise<ExamSection[]> => {
    setLoadingSections(true);
    try {
      const fetched = await getExamSections(examId);
      setSections(fetched);
      return fetched;
    } catch (e) {
      console.error('Error fetching exam sections:', e);
      setSections([]);
      return [];
    } finally {
      setLoadingSections(false);
    }
  };

  // Load topics when a section is clicked
  const loadTopicsForSection = async (sectionId: string): Promise<ExamTopic[]> => {
    setLoadingTopics(true);
    try {
      // Get root topics
      const fetched = await getExamTopics(sectionId, null);
      setTopics(fetched);
      return fetched;
    } catch (e) {
      console.error('Error fetching exam topics:', e);
      setTopics([]);
      return [];
    } finally {
      setLoadingTopics(false);
    }
  };

  // Step 1: Click Exam
  const handleExamClick = async (exam: Exam) => {
    setActiveExam(exam);
    setActiveSection(null);
    setActiveTopic(null);
    setSearchQuery('');
    const loadedSections = await loadSectionsForExam(exam.id);
    setCurrentStep(2);
  };

  // Step 2: Click Subject / Section
  const handleSectionClick = async (sec: ExamSection) => {
    if (!activeExam) return;
    setActiveSection(sec);
    setActiveTopic(null);
    setSearchQuery('');
    const loadedTopics = await loadTopicsForSection(sec.id);

    if (loadedTopics.length === 0) {
      // No topics exist for this subject -> complete selection directly
      saveLastUsedTaxonomyContext({
        examId: activeExam.id,
        examName: activeExam.name,
        sectionId: sec.id,
        sectionName: sec.name,
        topicId: null,
        topicName: null,
      });
      onSelect({
        exam: activeExam,
        section: sec,
        topic: null,
      });
    } else {
      // Topics exist -> go to step 3
      setCurrentStep(3);
    }
  };

  // Step 3: Click Topic (or All Topics)
  const handleTopicClick = (topic: ExamTopic | null) => {
    if (!activeExam || !activeSection) return;
    setActiveTopic(topic);
    saveLastUsedTaxonomyContext({
      examId: activeExam.id,
      examName: activeExam.name,
      sectionId: activeSection.id,
      sectionName: activeSection.name,
      topicId: topic ? topic.id : null,
      topicName: topic ? topic.name : null,
    });
    onSelect({
      exam: activeExam,
      section: activeSection,
      topic,
    });
  };

  // Resume last used context
  const handleResumeLastContext = async () => {
    if (!lastContext) return;
    const targetExam = exams.find((e) => e.id === lastContext.examId);
    if (!targetExam) return;

    setActiveExam(targetExam);
    const loadedSections = await loadSectionsForExam(targetExam.id);
    const targetSection = loadedSections.find((s) => s.id === lastContext.sectionId);

    if (!targetSection) {
      setCurrentStep(2);
      return;
    }

    setActiveSection(targetSection);
    const loadedTopics = await loadTopicsForSection(targetSection.id);
    const targetTopic = lastContext.topicId ? loadedTopics.find((t) => t.id === lastContext.topicId) || null : null;
    setActiveTopic(targetTopic);

    onSelect({
      exam: targetExam,
      section: targetSection,
      topic: targetTopic,
    });
  };

  // Filtered lists by search
  const filteredExams = useMemo(() => {
    if (!searchQuery.trim()) return exams;
    const q = searchQuery.toLowerCase();
    return exams.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q) ||
        (e.short_code && e.short_code.toLowerCase().includes(q))
    );
  }, [exams, searchQuery]);

  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return sections;
    const q = searchQuery.toLowerCase();
    return sections.filter((s) => s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q));
  }, [sections, searchQuery]);

  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics;
    const q = searchQuery.toLowerCase();
    return topics.filter((t) => t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q));
  }, [topics, searchQuery]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
      
      {/* Top Header & Step Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
        </div>

        {/* Visual Step Pills */}
        <div className="flex items-center space-x-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200/60 self-start sm:self-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setCurrentStep(1);
              setSearchQuery('');
            }}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 ${
              currentStep === 1
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-800 text-[11px] flex items-center justify-center font-black">
              1
            </span>
            <span>Exam</span>
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />

          <button
            type="button"
            disabled={!activeExam}
            onClick={() => {
              if (activeExam) {
                setCurrentStep(2);
                setSearchQuery('');
              }
            }}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 ${
              currentStep === 2
                ? 'bg-white text-brand-700 shadow-sm'
                : !activeExam
                ? 'opacity-40 cursor-not-allowed text-slate-400'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-800 text-[11px] flex items-center justify-center font-black">
              2
            </span>
            <span>Subject</span>
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />

          <button
            type="button"
            disabled={!activeSection || topics.length === 0}
            onClick={() => {
              if (activeSection && topics.length > 0) {
                setCurrentStep(3);
                setSearchQuery('');
              }
            }}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 ${
              currentStep === 3
                ? 'bg-white text-brand-700 shadow-sm'
                : !activeSection || topics.length === 0
                ? 'opacity-40 cursor-not-allowed text-slate-400'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-800 text-[11px] flex items-center justify-center font-black">
              3
            </span>
            <span>Topic</span>
          </button>
        </div>
      </div>

      {/* "Continue where you left off" Quick-Resume Banner */}
      {currentStep === 1 && lastContext && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-brand-50 to-indigo-50/50 border border-brand-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="font-extrabold text-slate-900 block">Continue where you left off</span>
              <span className="text-slate-600 font-semibold">
                {lastContext.examName} → {lastContext.sectionName}
                {lastContext.topicName ? ` → ${lastContext.topicName}` : ''}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResumeLastContext}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 transition-all self-end sm:self-auto"
          >
            <span>Resume Context</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search Input for Current Step */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            currentStep === 1
              ? 'Search examination (e.g. SSC CGL, UPSC, NEET, CUET)...'
              : currentStep === 2
              ? `Search subjects for ${activeExam?.name || 'examination'}...`
              : `Search topics in ${activeSection?.name || 'subject'}...`
          }
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-brand-500 focus:outline-none transition-all"
        />
      </div>

      {/* STEP 1: EXAM SELECTION */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
              Select Examination ({filteredExams.length})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredExams.map((exam) => {
              const isSelected = activeExam?.id === exam.id;
              return (
                <div
                  key={exam.id}
                  onClick={() => handleExamClick(exam)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                    isSelected
                      ? 'border-brand-600 bg-brand-50/50 shadow-md shadow-brand-500/10'
                      : 'border-slate-200/80 bg-white hover:border-brand-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-700 group-hover:bg-brand-100 group-hover:text-brand-700'
                      }`}
                    >
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate group-hover:text-brand-700">
                        {exam.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-medium truncate">
                        {exam.short_code || exam.slug}
                      </p>
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected
                        ? 'text-brand-600 translate-x-1'
                        : 'text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5'
                    }`}
                  />
                </div>
              );
            })}

            {filteredExams.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-400 text-xs">
                No examinations found matching &quot;{searchQuery}&quot;.
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: SUBJECT SELECTION */}
      {currentStep === 2 && activeExam && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase text-brand-600 block">
                {activeExam.name}
              </span>
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Select Subject ({filteredSections.length})
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setCurrentStep(1);
                setSearchQuery('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              ← Choose another exam
            </button>
          </div>

          {loadingSections ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Loading subjects for {activeExam.name}...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredSections.map((sec) => {
                const isSelected = activeSection?.id === sec.id;
                return (
                  <div
                    key={sec.id}
                    onClick={() => handleSectionClick(sec)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/50 shadow-md shadow-brand-500/10'
                        : 'border-slate-200/80 bg-white hover:border-brand-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-brand-600 text-white'
                            : 'bg-slate-100 text-slate-700 group-hover:bg-brand-100 group-hover:text-brand-700'
                        }`}
                      >
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-black text-slate-900 truncate group-hover:text-brand-700">
                          {sec.name}
                        </h4>
                        {sec.stage?.name && (
                          <span className="text-[10px] font-bold text-slate-500 px-1.5 py-0.5 rounded bg-slate-100">
                            {sec.stage.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <ArrowRight
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isSelected
                          ? 'text-brand-600 translate-x-1'
                          : 'text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5'
                      }`}
                    />
                  </div>
                );
              })}

              {filteredSections.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-400 text-xs">
                  No subjects found for this examination.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 3: TOPIC SELECTION */}
      {currentStep === 3 && activeExam && activeSection && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase text-brand-600 block">
                {activeExam.name} → {activeSection.name}
              </span>
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Select Topic ({filteredTopics.length})
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setCurrentStep(2);
                setSearchQuery('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              ← Choose another subject
            </button>
          </div>

          {loadingTopics ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Loading topics for {activeSection.name}...
            </div>
          ) : (
            <div className="space-y-3">
              {/* Optional: "All Topics in this Subject" */}
              {allowAllTopics && (
                <div
                  onClick={() => handleTopicClick(null)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                    activeTopic === null
                      ? 'border-brand-600 bg-brand-50/50 shadow-sm'
                      : 'border-dashed border-slate-300 bg-slate-50 hover:bg-white hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center font-bold">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900">
                        All Topics ({activeSection.name})
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        View questions across all chapters and units in this subject.
                      </p>
                    </div>
                  </div>
                  <Check className={`w-4 h-4 ${activeTopic === null ? 'text-brand-600' : 'text-slate-300'}`} />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredTopics.map((topic) => {
                  const isSelected = activeTopic?.id === topic.id;
                  return (
                    <div
                      key={topic.id}
                      onClick={() => handleTopicClick(topic)}
                      className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50/50 shadow-md shadow-brand-500/10'
                          : 'border-slate-200/80 bg-white hover:border-brand-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <h4 className="text-xs font-black text-slate-900 truncate group-hover:text-brand-700">
                          {topic.name}
                        </h4>
                        {topic.is_high_yield && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-extrabold bg-amber-100 text-amber-800">
                            High Yield
                          </span>
                        )}
                      </div>

                      <Check
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-brand-600' : 'text-slate-200 group-hover:text-slate-400'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {filteredTopics.length === 0 && topics.length > 0 && (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No topics found matching &quot;{searchQuery}&quot;.
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
