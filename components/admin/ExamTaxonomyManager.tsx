'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  Layers, 
  FolderTree, 
  BookOpen, 
  ChevronRight, 
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Info
} from 'lucide-react';
import { isValidQuestionPrefix } from '@/lib/questions/questionCode';
import { supabase } from '@/lib/supabase/client';
import { Exam, ExamStage, ExamSection, ExamTopic } from '@/lib/types';

interface ExamTaxonomyManagerProps {
  exams: Exam[];
  initialExamId?: string;
  onRefreshExams?: () => void;
}

export const ExamTaxonomyManager: React.FC<ExamTaxonomyManagerProps> = ({
  exams,
  initialExamId,
}) => {
  // Currently selected hierarchy path
  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId || exams[0]?.id || '');
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  // Data lists
  const [stages, setStages] = useState<ExamStage[]>([]);
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [rootTopics, setRootTopics] = useState<ExamTopic[]>([]);
  const [subtopics, setSubtopics] = useState<ExamTopic[]>([]);

  // Loading states
  const [loadingStages, setLoadingStages] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [loadingSubtopics, setLoadingSubtopics] = useState(false);
  const [saving, setSaving] = useState(false);

  // Notification banners
  const [notification, setNotification] = useState<{ message: string; isError?: boolean } | null>(null);

  // Modals state
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [isSubtopicModalOpen, setIsSubtopicModalOpen] = useState(false);

  // Target being edited (null = adding new)
  const [editingStage, setEditingStage] = useState<ExamStage | null>(null);
  const [editingSection, setEditingSection] = useState<ExamSection | null>(null);
  const [editingTopic, setEditingTopic] = useState<ExamTopic | null>(null);
  const [editingSubtopic, setEditingSubtopic] = useState<ExamTopic | null>(null);

  // Form Fields: Stage
  const [stageName, setStageName] = useState('');
  const [stageCode, setStageCode] = useState('');
  const [stageDesc, setStageDesc] = useState('');
  const [stageOrder, setStageOrder] = useState(1);
  const [stageActive, setStageActive] = useState(true);

  // Form Fields: Section
  const [sectionName, setSectionName] = useState('');
  const [sectionSlug, setSectionSlug] = useState('');
  const [sectionShortCode, setSectionShortCode] = useState('');
  const [sectionPrefix, setSectionPrefix] = useState('');
  const [sectionStageId, setSectionStageId] = useState<string | null>(null);
  const [sectionOrder, setSectionOrder] = useState(1);
  const [sectionActive, setSectionActive] = useState(true);

  // Form Fields: Topic
  const [topicName, setTopicName] = useState('');
  const [topicSlug, setTopicSlug] = useState('');
  const [topicDesc, setTopicDesc] = useState('');
  const [topicOrder, setTopicOrder] = useState(1);
  const [topicHighYield, setTopicHighYield] = useState(false);
  const [topicActive, setTopicActive] = useState(true);

  // Form Fields: Subtopic
  const [subtopicName, setSubtopicName] = useState('');
  const [subtopicSlug, setSubtopicSlug] = useState('');
  const [subtopicDesc, setSubtopicDesc] = useState('');
  const [subtopicOrder, setSubtopicOrder] = useState(1);
  const [subtopicActive, setSubtopicActive] = useState(true);

  const showNotify = (message: string, isError = false) => {
    setNotification({ message, isError });
    setTimeout(() => setNotification(null), 4500);
  };

  // Sync initialExamId if prop updates
  useEffect(() => {
    if (initialExamId && initialExamId !== selectedExamId) {
      setSelectedExamId(initialExamId);
      setSelectedStageId(null);
      setSelectedSectionId(null);
      setSelectedTopicId(null);
    }
  }, [initialExamId]);

  // Load stages when selectedExamId changes
  useEffect(() => {
    if (!selectedExamId) {
      setStages([]);
      setSections([]);
      setRootTopics([]);
      setSubtopics([]);
      return;
    }
    loadStages();
  }, [selectedExamId]);

  const loadStages = async () => {
    if (!selectedExamId) return;
    setLoadingStages(true);
    try {
      const { data, error } = await supabase
        .from('exam_stages')
        .select('*')
        .eq('exam_id', selectedExamId)
        .order('display_order', { ascending: true });

      if (error) throw error;
      const loadedStages = (data as ExamStage[]) || [];
      setStages(loadedStages);

      if (loadedStages.length > 0) {
        const stageMatch = loadedStages.find((s) => s.id === selectedStageId);
        const nextStageId = stageMatch ? stageMatch.id : loadedStages[0].id;
        setSelectedStageId(nextStageId);
      } else {
        setSelectedStageId(null);
      }
    } catch (err: any) {
      showNotify(err.message || 'Failed to load exam stages', true);
    } finally {
      setLoadingStages(false);
    }
  };

  // Load sections when selectedExamId or selectedStageId changes
  useEffect(() => {
    if (!selectedExamId) return;
    loadSections();
  }, [selectedExamId, selectedStageId, stages.length]);

  const loadSections = async () => {
    if (!selectedExamId) return;
    setLoadingSections(true);
    try {
      let query = supabase
        .from('exam_sections')
        .select('*')
        .eq('exam_id', selectedExamId);

      if (stages.length > 0) {
        if (selectedStageId) {
          query = query.eq('stage_id', selectedStageId);
        } else {
          query = query.is('stage_id', null);
        }
      } else {
        query = query.is('stage_id', null);
      }

      const { data, error } = await query.order('display_order', { ascending: true });
      if (error) throw error;

      const loadedSections = (data as ExamSection[]) || [];
      setSections(loadedSections);

      if (loadedSections.length > 0) {
        const secMatch = loadedSections.find((s) => s.id === selectedSectionId);
        setSelectedSectionId(secMatch ? secMatch.id : loadedSections[0].id);
      } else {
        setSelectedSectionId(null);
      }
    } catch (err: any) {
      showNotify(err.message || 'Failed to load sections', true);
    } finally {
      setLoadingSections(false);
    }
  };

  // Load root topics when selectedSectionId changes
  useEffect(() => {
    if (!selectedSectionId) {
      setRootTopics([]);
      setSubtopics([]);
      setSelectedTopicId(null);
      return;
    }
    loadRootTopics();
  }, [selectedSectionId]);

  const loadRootTopics = async () => {
    if (!selectedSectionId) return;
    setLoadingTopics(true);
    try {
      const { data, error } = await supabase
        .from('exam_topics')
        .select('*')
        .eq('section_id', selectedSectionId)
        .is('parent_topic_id', null)
        .order('display_order', { ascending: true });

      if (error) throw error;
      const loadedTopics = (data as ExamTopic[]) || [];
      setRootTopics(loadedTopics);

      if (loadedTopics.length > 0) {
        const topMatch = loadedTopics.find((t) => t.id === selectedTopicId);
        setSelectedTopicId(topMatch ? topMatch.id : loadedTopics[0].id);
      } else {
        setSelectedTopicId(null);
      }
    } catch (err: any) {
      showNotify(err.message || 'Failed to load topics', true);
    } finally {
      setLoadingTopics(false);
    }
  };

  // Load subtopics when selectedTopicId changes
  useEffect(() => {
    if (!selectedTopicId) {
      setSubtopics([]);
      return;
    }
    loadSubtopics();
  }, [selectedTopicId]);

  const loadSubtopics = async () => {
    if (!selectedTopicId) return;
    setLoadingSubtopics(true);
    try {
      const { data, error } = await supabase
        .from('exam_topics')
        .select('*')
        .eq('parent_topic_id', selectedTopicId)
        .order('display_order', { ascending: true });

      if (error) throw error;
      setSubtopics((data as ExamTopic[]) || []);
    } catch (err: any) {
      showNotify(err.message || 'Failed to load subtopics', true);
    } finally {
      setLoadingSubtopics(false);
    }
  };

  // -------------------------------------------------------------
  // STAGE CRUD & ACTIONS
  // -------------------------------------------------------------
  const openStageModal = (stg?: ExamStage) => {
    if (stg) {
      setEditingStage(stg);
      setStageName(stg.name);
      setStageCode(stg.code || '');
      setStageDesc(stg.description || '');
      setStageOrder(stg.display_order);
      setStageActive(stg.is_active);
    } else {
      setEditingStage(null);
      setStageName('');
      setStageCode('');
      setStageDesc('');
      setStageOrder(stages.length + 1);
      setStageActive(true);
    }
    setIsStageModalOpen(true);
  };

  const handleSaveStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !stageName.trim()) return;
    setSaving(true);
    try {
      const payload = {
        exam_id: selectedExamId,
        name: stageName.trim(),
        code: stageCode.trim() || null,
        description: stageDesc.trim() || null,
        display_order: Number(stageOrder) || 1,
        is_active: stageActive,
        updated_at: new Date().toISOString(),
      };

      if (editingStage) {
        const { error } = await supabase
          .from('exam_stages')
          .update(payload)
          .eq('id', editingStage.id);
        if (error) throw error;
        showNotify(`Stage "${stageName}" updated successfully!`);
      } else {
        const { data, error } = await supabase
          .from('exam_stages')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        showNotify(`New stage "${stageName}" added!`);
        if (data) setSelectedStageId(data.id);
      }

      setIsStageModalOpen(false);
      await loadStages();
    } catch (err: any) {
      showNotify(err.message || 'Failed to save stage', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStageActive = async (stg: ExamStage) => {
    try {
      const nextActive = !stg.is_active;
      const { error } = await supabase
        .from('exam_stages')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', stg.id);
      if (error) throw error;
      setStages((prev) =>
        prev.map((s) => (s.id === stg.id ? { ...s, is_active: nextActive } : s))
      );
      showNotify(`Stage "${stg.name}" ${nextActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      showNotify(err.message || 'Failed to update stage status', true);
    }
  };

  const handleReorderStage = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= stages.length) return;

    const current = stages[index];
    const adjacent = stages[targetIdx];

    try {
      await Promise.all([
        supabase
          .from('exam_stages')
          .update({ display_order: adjacent.display_order, updated_at: new Date().toISOString() })
          .eq('id', current.id),
        supabase
          .from('exam_stages')
          .update({ display_order: current.display_order, updated_at: new Date().toISOString() })
          .eq('id', adjacent.id),
      ]);
      await loadStages();
    } catch (err: any) {
      showNotify(err.message || 'Failed to reorder stages', true);
    }
  };

  const handleDeleteStage = async (stg: ExamStage) => {
    const { count } = await supabase
      .from('exam_sections')
      .select('*', { count: 'exact', head: true })
      .eq('stage_id', stg.id);

    if (count && count > 0) {
      alert(`Cannot delete stage "${stg.name}": It has ${count} sections attached to it. Please delete or reassign its sections first, or simply toggle this stage to Inactive.`);
      return;
    }

    if (!confirm(`Are you sure you want to delete stage "${stg.name}"? This cannot be undone.`)) return;

    try {
      const { error } = await supabase.from('exam_stages').delete().eq('id', stg.id);
      if (error) throw error;
      showNotify(`Stage "${stg.name}" deleted.`);
      await loadStages();
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete stage', true);
    }
  };

  // -------------------------------------------------------------
  // SECTION CRUD & ACTIONS
  // -------------------------------------------------------------
  const openSectionModal = (sec?: ExamSection) => {
    if (sec) {
      setEditingSection(sec);
      setSectionName(sec.name);
      setSectionSlug(sec.slug);
      setSectionShortCode(sec.short_code || '');
      setSectionPrefix(sec.question_prefix || '');
      setSectionStageId(sec.stage_id || null);
      setSectionOrder(sec.display_order);
      setSectionActive(sec.is_active);
    } else {
      setEditingSection(null);
      setSectionName('');
      setSectionSlug('');
      setSectionShortCode('');
      setSectionPrefix('');
      setSectionStageId(selectedStageId || null);
      setSectionOrder(sections.length + 1);
      setSectionActive(true);
    }
    setIsSectionModalOpen(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !sectionName.trim()) return;
    const prefix = sectionPrefix.trim().toUpperCase();
    if (prefix && !isValidQuestionPrefix(prefix)) {
      showNotify('The question number prefix must be 2 to 4 letters, such as AP.', true);
      return;
    }
    setSaving(true);
    try {
      const autoSlug = (sectionSlug.trim() || sectionName.trim())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const payload = {
        exam_id: selectedExamId,
        stage_id: sectionStageId || null,
        name: sectionName.trim(),
        slug: autoSlug,
        short_code: sectionShortCode.trim() || null,
        // Sent only when changed, so sections can still be saved before the column exists
        ...(prefix !== (editingSection?.question_prefix || '') && { question_prefix: prefix || null }),
        display_order: Number(sectionOrder) || 1,
        is_active: sectionActive,
        updated_at: new Date().toISOString(),
      };

      if (editingSection) {
        const { error } = await supabase
          .from('exam_sections')
          .update(payload)
          .eq('id', editingSection.id);
        if (error) throw error;
        showNotify(`Section "${sectionName}" updated!`);
      } else {
        const { data, error } = await supabase
          .from('exam_sections')
          .insert(payload)
          .select()
          .single();
        if (error) {
          if (error.code === '23505' && !error.message.includes('number prefix')) {
            throw new Error(`A section with slug "${autoSlug}" already exists in this exam/stage.`);
          }
          throw error;
        }
        showNotify(`New section "${sectionName}" created!`);
        if (data) setSelectedSectionId(data.id);
      }

      setIsSectionModalOpen(false);
      await loadSections();
    } catch (err: any) {
      showNotify(err.message || 'Failed to save section', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSectionActive = async (sec: ExamSection) => {
    try {
      const nextActive = !sec.is_active;
      const { error } = await supabase
        .from('exam_sections')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', sec.id);
      if (error) throw error;
      setSections((prev) =>
        prev.map((s) => (s.id === sec.id ? { ...s, is_active: nextActive } : s))
      );
      showNotify(`Section "${sec.name}" ${nextActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      showNotify(err.message || 'Failed to update section status', true);
    }
  };

  const handleReorderSection = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;

    const current = sections[index];
    const adjacent = sections[targetIdx];

    try {
      await Promise.all([
        supabase
          .from('exam_sections')
          .update({ display_order: adjacent.display_order, updated_at: new Date().toISOString() })
          .eq('id', current.id),
        supabase
          .from('exam_sections')
          .update({ display_order: current.display_order, updated_at: new Date().toISOString() })
          .eq('id', adjacent.id),
      ]);
      await loadSections();
    } catch (err: any) {
      showNotify(err.message || 'Failed to reorder sections', true);
    }
  };

  const handleDeleteSection = async (sec: ExamSection) => {
    const [topRes, qRes, psRes, smRes] = await Promise.all([
      supabase.from('exam_topics').select('*', { count: 'exact', head: true }).eq('section_id', sec.id),
      supabase.from('questions').select('id', { count: 'exact', head: true }).eq('section_id', sec.id),
      supabase.from('practice_sets').select('*', { count: 'exact', head: true }).eq('section_id', sec.id),
      supabase.from('study_materials').select('*', { count: 'exact', head: true }).eq('section_id', sec.id),
    ]);

    const topicCount = topRes.count || 0;
    const contentCount = (qRes.count || 0) + (psRes.count || 0) + (smRes.count || 0);

    if (topicCount > 0 || contentCount > 0) {
      alert(`Cannot delete section "${sec.name}": It contains ${topicCount} topics and is referenced by ${contentCount} questions/sets/materials. Please toggle this section to Inactive instead of deleting it.`);
      return;
    }

    if (!confirm(`Are you sure you want to delete section "${sec.name}"? This cannot be undone.`)) return;

    try {
      const { error } = await supabase.from('exam_sections').delete().eq('id', sec.id);
      if (error) throw error;
      showNotify(`Section "${sec.name}" deleted.`);
      await loadSections();
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete section', true);
    }
  };

  // -------------------------------------------------------------
  // TOPIC CRUD & ACTIONS
  // -------------------------------------------------------------
  const openTopicModal = (top?: ExamTopic) => {
    if (top) {
      setEditingTopic(top);
      setTopicName(top.name);
      setTopicSlug(top.slug);
      setTopicDesc(top.description || '');
      setTopicOrder(top.display_order);
      setTopicHighYield(top.is_high_yield || false);
      setTopicActive(top.is_active);
    } else {
      setEditingTopic(null);
      setTopicName('');
      setTopicSlug('');
      setTopicDesc('');
      setTopicOrder(rootTopics.length + 1);
      setTopicHighYield(false);
      setTopicActive(true);
    }
    setIsTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSectionId || !topicName.trim()) return;
    setSaving(true);
    try {
      const autoSlug = (topicSlug.trim() || topicName.trim())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const payload = {
        section_id: selectedSectionId,
        parent_topic_id: null,
        name: topicName.trim(),
        slug: autoSlug,
        description: topicDesc.trim() || null,
        display_order: Number(topicOrder) || 1,
        is_high_yield: topicHighYield,
        is_active: topicActive,
        updated_at: new Date().toISOString(),
      };

      if (editingTopic) {
        const { error } = await supabase
          .from('exam_topics')
          .update(payload)
          .eq('id', editingTopic.id);
        if (error) throw error;
        showNotify(`Topic "${topicName}" updated!`);
      } else {
        const { data, error } = await supabase
          .from('exam_topics')
          .insert(payload)
          .select()
          .single();
        if (error) {
          if (error.code === '23505') {
            throw new Error(`A topic with slug "${autoSlug}" already exists in this section.`);
          }
          throw error;
        }
        showNotify(`New topic "${topicName}" added!`);
        if (data) setSelectedTopicId(data.id);
      }

      setIsTopicModalOpen(false);
      await loadRootTopics();
    } catch (err: any) {
      showNotify(err.message || 'Failed to save topic', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTopicActive = async (top: ExamTopic) => {
    try {
      const nextActive = !top.is_active;
      const { error } = await supabase
        .from('exam_topics')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', top.id);
      if (error) throw error;
      setRootTopics((prev) =>
        prev.map((t) => (t.id === top.id ? { ...t, is_active: nextActive } : t))
      );
      showNotify(`Topic "${top.name}" ${nextActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      showNotify(err.message || 'Failed to update topic status', true);
    }
  };

  const handleReorderTopic = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= rootTopics.length) return;

    const current = rootTopics[index];
    const adjacent = rootTopics[targetIdx];

    try {
      await Promise.all([
        supabase
          .from('exam_topics')
          .update({ display_order: adjacent.display_order, updated_at: new Date().toISOString() })
          .eq('id', current.id),
        supabase
          .from('exam_topics')
          .update({ display_order: current.display_order, updated_at: new Date().toISOString() })
          .eq('id', adjacent.id),
      ]);
      await loadRootTopics();
    } catch (err: any) {
      showNotify(err.message || 'Failed to reorder topics', true);
    }
  };

  const handleDeleteTopic = async (top: ExamTopic) => {
    const [subRes, qRes, psRes, smRes] = await Promise.all([
      supabase.from('exam_topics').select('*', { count: 'exact', head: true }).eq('parent_topic_id', top.id),
      supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_topic_id', top.id),
      supabase.from('practice_sets').select('*', { count: 'exact', head: true }).eq('exam_topic_id', top.id),
      supabase.from('study_materials').select('*', { count: 'exact', head: true }).eq('exam_topic_id', top.id),
    ]);

    const subCount = subRes.count || 0;
    const contentCount = (qRes.count || 0) + (psRes.count || 0) + (smRes.count || 0);

    if (subCount > 0 || contentCount > 0) {
      alert(`Cannot delete topic "${top.name}": It contains ${subCount} subtopics and is referenced by ${contentCount} questions/sets/materials. Please toggle this topic to Inactive instead.`);
      return;
    }

    if (!confirm(`Are you sure you want to delete topic "${top.name}"? This cannot be undone.`)) return;

    try {
      const { error } = await supabase.from('exam_topics').delete().eq('id', top.id);
      if (error) throw error;
      showNotify(`Topic "${top.name}" deleted.`);
      await loadRootTopics();
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete topic', true);
    }
  };

  // -------------------------------------------------------------
  // SUBTOPIC CRUD & ACTIONS
  // -------------------------------------------------------------
  const openSubtopicModal = (subtop?: ExamTopic) => {
    if (subtop) {
      setEditingSubtopic(subtop);
      setSubtopicName(subtop.name);
      setSubtopicSlug(subtop.slug);
      setSubtopicDesc(subtop.description || '');
      setSubtopicOrder(subtop.display_order);
      setSubtopicActive(subtop.is_active);
    } else {
      setEditingSubtopic(null);
      setSubtopicName('');
      setSubtopicSlug('');
      setSubtopicDesc('');
      setSubtopicOrder(subtopics.length + 1);
      setSubtopicActive(true);
    }
    setIsSubtopicModalOpen(true);
  };

  const handleSaveSubtopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSectionId || !selectedTopicId || !subtopicName.trim()) return;
    setSaving(true);
    try {
      const autoSlug = (subtopicSlug.trim() || subtopicName.trim())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const payload = {
        section_id: selectedSectionId,
        parent_topic_id: selectedTopicId,
        name: subtopicName.trim(),
        slug: autoSlug,
        description: subtopicDesc.trim() || null,
        display_order: Number(subtopicOrder) || 1,
        is_high_yield: false,
        is_active: subtopicActive,
        updated_at: new Date().toISOString(),
      };

      if (editingSubtopic) {
        const { error } = await supabase
          .from('exam_topics')
          .update(payload)
          .eq('id', editingSubtopic.id);
        if (error) throw error;
        showNotify(`Subtopic "${subtopicName}" updated!`);
      } else {
        const { error } = await supabase
          .from('exam_topics')
          .insert(payload);
        if (error) {
          if (error.code === '23505') {
            throw new Error(`A subtopic with slug "${autoSlug}" already exists under this topic.`);
          }
          throw error;
        }
        showNotify(`New subtopic "${subtopicName}" added!`);
      }

      setIsSubtopicModalOpen(false);
      await loadSubtopics();
    } catch (err: any) {
      showNotify(err.message || 'Failed to save subtopic', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSubtopicActive = async (subtop: ExamTopic) => {
    try {
      const nextActive = !subtop.is_active;
      const { error } = await supabase
        .from('exam_topics')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', subtop.id);
      if (error) throw error;
      setSubtopics((prev) =>
        prev.map((s) => (s.id === subtop.id ? { ...s, is_active: nextActive } : s))
      );
      showNotify(`Subtopic "${subtop.name}" ${nextActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      showNotify(err.message || 'Failed to update subtopic status', true);
    }
  };

  const handleReorderSubtopic = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= subtopics.length) return;

    const current = subtopics[index];
    const adjacent = subtopics[targetIdx];

    try {
      await Promise.all([
        supabase
          .from('exam_topics')
          .update({ display_order: adjacent.display_order, updated_at: new Date().toISOString() })
          .eq('id', current.id),
        supabase
          .from('exam_topics')
          .update({ display_order: current.display_order, updated_at: new Date().toISOString() })
          .eq('id', adjacent.id),
      ]);
      await loadSubtopics();
    } catch (err: any) {
      showNotify(err.message || 'Failed to reorder subtopics', true);
    }
  };

  const handleDeleteSubtopic = async (subtop: ExamTopic) => {
    const [qRes, psRes, smRes] = await Promise.all([
      supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_topic_id', subtop.id),
      supabase.from('practice_sets').select('*', { count: 'exact', head: true }).eq('exam_topic_id', subtop.id),
      supabase.from('study_materials').select('*', { count: 'exact', head: true }).eq('exam_topic_id', subtop.id),
    ]);

    const contentCount = (qRes.count || 0) + (psRes.count || 0) + (smRes.count || 0);

    if (contentCount > 0) {
      alert(`Cannot delete subtopic "${subtop.name}": It is referenced by ${contentCount} questions/sets/materials. Please toggle it to Inactive instead.`);
      return;
    }

    if (!confirm(`Are you sure you want to delete subtopic "${subtop.name}"? This cannot be undone.`)) return;

    try {
      const { error } = await supabase.from('exam_topics').delete().eq('id', subtop.id);
      if (error) throw error;
      showNotify(`Subtopic "${subtop.name}" deleted.`);
      await loadSubtopics();
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete subtopic', true);
    }
  };

  const currentStage = stages.find((s) => s.id === selectedStageId);
  const currentSection = sections.find((sec) => sec.id === selectedSectionId);
  const currentTopic = rootTopics.find((t) => t.id === selectedTopicId);

  return (
    <div className="space-y-6 text-xs">
      {/* Top Header & Exam Selector */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-xl bg-brand-50 text-brand-600 font-extrabold">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Exam Syllabus & Taxonomy Hierarchy
              </h2>
              <p className="text-xs text-slate-500">
                Manage Stages, Exam Sections, Chapters, and Subtopics with full ordering and activation controls.
              </p>
            </div>
          </div>
        </div>

        {/* Exam Selection Dropdown */}
        <div className="flex items-center space-x-3">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px] shrink-0">
            Selected Exam:
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              setSelectedStageId(null);
              setSelectedSectionId(null);
              setSelectedTopicId(null);
            }}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900 min-w-[220px] focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all shadow-sm"
          >
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center space-x-2 transition-all ${
            notification.isError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notification.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* 4-Column Cascading Tree View */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        
        {/* ========================================================= */}
        {/* COLUMN 1: STAGES / TIERS                                  */}
        {/* ========================================================= */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col min-h-[540px]">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-3xl">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Level 1
              </span>
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>Stages / Tiers</span>
                <span className="text-xs font-mono font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">
                  {stages.length}
                </span>
              </h3>
            </div>
            <button
              onClick={() => openStageModal()}
              className="p-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-sm transition-all"
              title="Add Examination Stage"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-2">
            {loadingStages ? (
              <div className="py-16 text-center text-slate-400 space-y-2">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-brand-600" />
                <p>Loading stages...</p>
              </div>
            ) : stages.length === 0 ? (
              <div className="p-5 text-center text-slate-400 space-y-2 bg-slate-50/60 rounded-2xl my-4">
                <Info className="w-6 h-6 mx-auto text-slate-300" />
                <p className="font-bold text-slate-600">Single-Tier Exam</p>
                <p className="text-[11px]">
                  No separate stages defined (like NEET UG). Sections attach directly to the exam hub.
                </p>
                <button
                  onClick={() => openStageModal()}
                  className="mt-2 text-xs font-bold text-brand-600 hover:underline inline-block"
                >
                  + Add First Stage
                </button>
              </div>
            ) : (
              stages.map((stg, idx) => {
                const isSelected = stg.id === selectedStageId;
                return (
                  <div
                    key={stg.id}
                    onClick={() => setSelectedStageId(stg.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/50 shadow-sm ring-1 ring-brand-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            #{stg.display_order}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                              stg.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {stg.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 truncate">{stg.name}</h4>
                        {stg.code && (
                          <span className="text-[10px] font-mono text-slate-500">[{stg.code}]</span>
                        )}
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isSelected ? 'text-brand-600 translate-x-0.5' : 'text-slate-300'
                        }`}
                      />
                    </div>

                    {/* Quick Item Actions */}
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100/80 text-[11px]">
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderStage(idx, 'up');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === stages.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderStage(idx, 'down');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStageActive(stg);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                          title={stg.is_active ? 'Deactivate Stage' : 'Activate Stage'}
                        >
                          {stg.is_active ? (
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openStageModal(stg);
                          }}
                          className="p-1 text-slate-400 hover:text-brand-600 rounded hover:bg-slate-100"
                          title="Edit Stage"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteStage(stg);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                          title="Delete Stage"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 2: SECTIONS / SUBJECTS                             */}
        {/* ========================================================= */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col min-h-[540px]">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-3xl">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Level 2
              </span>
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>Sections / Subjects</span>
                <span className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {sections.length}
                </span>
              </h3>
            </div>
            <button
              onClick={() => openSectionModal()}
              className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition-all"
              title="Add Section"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-2">
            {loadingSections ? (
              <div className="py-16 text-center text-slate-400 space-y-2">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                <p>Loading sections...</p>
              </div>
            ) : sections.length === 0 ? (
              <div className="p-5 text-center text-slate-400 space-y-2 bg-slate-50/60 rounded-2xl my-4">
                <BookOpen className="w-6 h-6 mx-auto text-slate-300" />
                <p className="font-bold text-slate-600">No Sections Found</p>
                <p className="text-[11px]">
                  {stages.length > 0 && selectedStageId
                    ? `No sections added under "${currentStage?.name || 'this stage'}".`
                    : 'No sections configured for this exam yet.'}
                </p>
                <button
                  onClick={() => openSectionModal()}
                  className="mt-2 text-xs font-bold text-emerald-600 hover:underline inline-block"
                >
                  + Add Section
                </button>
              </div>
            ) : (
              sections.map((sec, idx) => {
                const isSelected = sec.id === selectedSectionId;
                return (
                  <div
                    key={sec.id}
                    onClick={() => setSelectedSectionId(sec.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/40 shadow-sm ring-1 ring-emerald-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            #{sec.display_order}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                              sec.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {sec.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 truncate">{sec.name}</h4>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-400 truncate">
                            /{sec.slug}
                          </span>
                          {sec.short_code && (
                            <span className="text-[9px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                              {sec.short_code}
                            </span>
                          )}
                          {sec.question_prefix && (
                            <span className="text-[10px] font-mono text-brand-700 bg-brand-50 px-1.5 rounded" title="Question number prefix">
                              {sec.question_prefix}1...
                            </span>
                          )}
                        </div>
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isSelected ? 'text-emerald-600 translate-x-0.5' : 'text-slate-300'
                        }`}
                      />
                    </div>

                    {/* Quick Item Actions */}
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100/80 text-[11px]">
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderSection(idx, 'up');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sections.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderSection(idx, 'down');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSectionActive(sec);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                          title={sec.is_active ? 'Deactivate Section' : 'Activate Section'}
                        >
                          {sec.is_active ? (
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openSectionModal(sec);
                          }}
                          className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100"
                          title="Edit Section"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSection(sec);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                          title="Delete Section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 3: TOPICS / CHAPTERS                               */}
        {/* ========================================================= */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col min-h-[540px]">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-3xl">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Level 3
              </span>
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>Topics / Chapters</span>
                <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  {rootTopics.length}
                </span>
              </h3>
            </div>
            <button
              disabled={!selectedSectionId}
              onClick={() => openTopicModal()}
              className="p-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl shadow-sm transition-all disabled:opacity-40"
              title="Add Root Topic"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-2">
            {!selectedSectionId ? (
              <div className="py-16 text-center text-slate-400 space-y-1">
                <FolderTree className="w-6 h-6 mx-auto text-slate-300" />
                <p>Select a Section first</p>
              </div>
            ) : loadingTopics ? (
              <div className="py-16 text-center text-slate-400 space-y-2">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-amber-600" />
                <p>Loading topics...</p>
              </div>
            ) : rootTopics.length === 0 ? (
              <div className="p-5 text-center text-slate-400 space-y-2 bg-slate-50/60 rounded-2xl my-4">
                <FolderTree className="w-6 h-6 mx-auto text-slate-300" />
                <p className="font-bold text-slate-600">No Topics in Section</p>
                <p className="text-[11px]">
                  Add chapters or topics under &ldquo;{currentSection?.name || 'this section'}&rdquo;.
                </p>
                <button
                  onClick={() => openTopicModal()}
                  className="mt-2 text-xs font-bold text-amber-600 hover:underline inline-block"
                >
                  + Add First Topic
                </button>
              </div>
            ) : (
              rootTopics.map((top, idx) => {
                const isSelected = top.id === selectedTopicId;
                return (
                  <div
                    key={top.id}
                    onClick={() => setSelectedTopicId(top.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/50 shadow-sm ring-1 ring-amber-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            #{top.display_order}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                              top.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {top.is_active ? 'Active' : 'Inactive'}
                          </span>
                          {top.is_high_yield && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-amber-100 text-amber-800">
                              High Yield
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-slate-900 truncate">{top.name}</h4>
                        <span className="text-[10px] font-mono text-slate-400 block truncate">
                          /{top.slug}
                        </span>
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isSelected ? 'text-amber-600 translate-x-0.5' : 'text-slate-300'
                        }`}
                      />
                    </div>

                    {/* Quick Item Actions */}
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100/80 text-[11px]">
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderTopic(idx, 'up');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === rootTopics.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderTopic(idx, 'down');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleTopicActive(top);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                          title={top.is_active ? 'Deactivate Topic' : 'Activate Topic'}
                        >
                          {top.is_active ? (
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTopicModal(top);
                          }}
                          className="p-1 text-slate-400 hover:text-amber-600 rounded hover:bg-slate-100"
                          title="Edit Topic"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTopic(top);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                          title="Delete Topic"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 4: SUBTOPICS                                       */}
        {/* ========================================================= */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col min-h-[540px]">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-3xl">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Level 4
              </span>
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>Subtopics</span>
                <span className="text-xs font-mono font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                  {subtopics.length}
                </span>
              </h3>
            </div>
            <button
              disabled={!selectedTopicId}
              onClick={() => openSubtopicModal()}
              className="p-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-sm transition-all disabled:opacity-40"
              title="Add Subtopic"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-2">
            {!selectedTopicId ? (
              <div className="py-16 text-center text-slate-400 space-y-1">
                <Sparkles className="w-6 h-6 mx-auto text-slate-300" />
                <p>Select a Topic first</p>
              </div>
            ) : loadingSubtopics ? (
              <div className="py-16 text-center text-slate-400 space-y-2">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-purple-600" />
                <p>Loading subtopics...</p>
              </div>
            ) : subtopics.length === 0 ? (
              <div className="p-5 text-center text-slate-400 space-y-2 bg-slate-50/60 rounded-2xl my-4">
                <Sparkles className="w-6 h-6 mx-auto text-slate-300" />
                <p className="font-bold text-slate-600">No Subtopics</p>
                <p className="text-[11px]">
                  Granular subtopics under &ldquo;{currentTopic?.name || 'this topic'}&rdquo; (optional).
                </p>
                <button
                  onClick={() => openSubtopicModal()}
                  className="mt-2 text-xs font-bold text-purple-600 hover:underline inline-block"
                >
                  + Add Subtopic
                </button>
              </div>
            ) : (
              subtopics.map((st, idx) => (
                <div
                  key={st.id}
                  className="p-3 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-slate-400">
                        #{st.display_order}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                          st.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {st.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 truncate">{st.name}</h4>
                    <span className="text-[10px] font-mono text-slate-400 block truncate">
                      /{st.slug}
                    </span>
                  </div>

                  {/* Quick Item Actions */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-100/80 text-[11px]">
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderSubtopic(idx, 'up')}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === subtopics.length - 1}
                        onClick={() => handleReorderSubtopic(idx, 'down')}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => handleToggleSubtopicActive(st)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                        title={st.is_active ? 'Deactivate Subtopic' : 'Activate Subtopic'}
                      >
                        {st.is_active ? (
                          <ToggleRight className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openSubtopicModal(st)}
                        className="p-1 text-slate-400 hover:text-purple-600 rounded hover:bg-slate-100"
                        title="Edit Subtopic"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtopic(st)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                        title="Delete Subtopic"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT STAGE                                   */}
      {/* ========================================================= */}
      {isStageModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingStage ? 'Edit Examination Stage' : 'Add Examination Stage'}
              </h3>
              <button onClick={() => setIsStageModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveStage} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Stage Name *</label>
                <input
                  type="text"
                  required
                  value={stageName}
                  onChange={(e) => setStageName(e.target.value)}
                  placeholder="e.g. Tier 1 Examination, Preliminary Examination"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Stage Code</label>
                  <input
                    type="text"
                    value={stageCode}
                    onChange={(e) => setStageCode(e.target.value)}
                    placeholder="e.g. TIER-1"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={stageOrder}
                    onChange={(e) => setStageOrder(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={stageDesc}
                  onChange={(e) => setStageDesc(e.target.value)}
                  placeholder="Brief description of tier/stage..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="stageActiveToggle"
                  checked={stageActive}
                  onChange={(e) => setStageActive(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-600"
                />
                <label htmlFor="stageActiveToggle" className="font-bold text-slate-700 cursor-pointer">
                  Stage is Active
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsStageModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-500/20"
                >
                  {saving ? 'Saving...' : editingStage ? 'Save Changes' : 'Create Stage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT SECTION                                 */}
      {/* ========================================================= */}
      {isSectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingSection ? 'Edit Section / Subject' : 'Add Section / Subject'}
              </h3>
              <button onClick={() => setIsSectionModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveSection} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Section Name *</label>
                <input
                  type="text"
                  required
                  value={sectionName}
                  onChange={(e) => setSectionName(e.target.value)}
                  placeholder="e.g. Quantitative Aptitude, Physics, General Test"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>

              {stages.length > 0 && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Attach to Stage</label>
                  <select
                    value={sectionStageId || ''}
                    onChange={(e) => setSectionStageId(e.target.value || null)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    <option value="">No Stage (Exam-Wide / Universal)</option>
                    {stages.map((stg) => (
                      <option key={stg.id} value={stg.id}>
                        {stg.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Slug (URL identifier)</label>
                  <input
                    type="text"
                    value={sectionSlug}
                    onChange={(e) => setSectionSlug(e.target.value)}
                    placeholder="auto-generated if blank"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={sectionOrder}
                    onChange={(e) => setSectionOrder(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Short Code (Optional)</label>
                <input
                  type="text"
                  value={sectionShortCode}
                  onChange={(e) => setSectionShortCode(e.target.value)}
                  placeholder="e.g. QA, BIO, LANG-EN"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                />
              </div>

              <div>
                <label htmlFor="sectionPrefix" className="font-bold text-slate-700 block mb-1">
                  Question Number Prefix
                </label>
                <input
                  id="sectionPrefix"
                  type="text"
                  maxLength={4}
                  value={sectionPrefix}
                  onChange={(e) => setSectionPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g. AP"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  New questions are numbered {sectionPrefix.trim() || 'AP'}1, {sectionPrefix.trim() || 'AP'}2... Only admins see these
                  numbers. Existing questions keep theirs.
                </p>
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="sectionActiveToggle"
                  checked={sectionActive}
                  onChange={(e) => setSectionActive(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600"
                />
                <label htmlFor="sectionActiveToggle" className="font-bold text-slate-700 cursor-pointer">
                  Section is Active
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsSectionModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-500/20"
                >
                  {saving ? 'Saving...' : editingSection ? 'Save Changes' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT TOPIC                                   */}
      {/* ========================================================= */}
      {isTopicModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingTopic ? 'Edit Topic / Chapter' : 'Add Root Topic / Chapter'}
              </h3>
              <button onClick={() => setIsTopicModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Topic Name *</label>
                <input
                  type="text"
                  required
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  placeholder="e.g. Percentage, Optics, Indian Polity"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Slug</label>
                  <input
                    type="text"
                    value={topicSlug}
                    onChange={(e) => setTopicSlug(e.target.value)}
                    placeholder="auto-generated if blank"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={topicOrder}
                    onChange={(e) => setTopicOrder(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={topicDesc}
                  onChange={(e) => setTopicDesc(e.target.value)}
                  placeholder="Chapter summary or concepts..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex items-center space-x-4 pt-1">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="topicActiveToggle"
                    checked={topicActive}
                    onChange={(e) => setTopicActive(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500"
                  />
                  <label htmlFor="topicActiveToggle" className="font-bold text-slate-700 cursor-pointer">
                    Topic is Active
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="topicHighYieldToggle"
                    checked={topicHighYield}
                    onChange={(e) => setTopicHighYield(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500"
                  />
                  <label htmlFor="topicHighYieldToggle" className="font-bold text-amber-800 cursor-pointer">
                    High Yield
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsTopicModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold shadow-md shadow-amber-500/20"
                >
                  {saving ? 'Saving...' : editingTopic ? 'Save Changes' : 'Create Topic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT SUBTOPIC                                */}
      {/* ========================================================= */}
      {isSubtopicModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingSubtopic ? 'Edit Subtopic' : 'Add Subtopic'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Parent: &ldquo;{currentTopic?.name}&rdquo;
                </p>
              </div>
              <button onClick={() => setIsSubtopicModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveSubtopic} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Subtopic Name *</label>
                <input
                  type="text"
                  required
                  value={subtopicName}
                  onChange={(e) => setSubtopicName(e.target.value)}
                  placeholder="e.g. Fundamental Rights, Ray Optics"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Slug</label>
                  <input
                    type="text"
                    value={subtopicSlug}
                    onChange={(e) => setSubtopicSlug(e.target.value)}
                    placeholder="auto-generated if blank"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={subtopicOrder}
                    onChange={(e) => setSubtopicOrder(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={subtopicDesc}
                  onChange={(e) => setSubtopicDesc(e.target.value)}
                  placeholder="Granular concept description..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="subtopicActiveToggle"
                  checked={subtopicActive}
                  onChange={(e) => setSubtopicActive(e.target.checked)}
                  className="w-4 h-4 rounded text-purple-600"
                />
                <label htmlFor="subtopicActiveToggle" className="font-bold text-slate-700 cursor-pointer">
                  Subtopic is Active
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsSubtopicModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-md shadow-purple-500/20"
                >
                  {saving ? 'Saving...' : editingSubtopic ? 'Save Changes' : 'Create Subtopic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
