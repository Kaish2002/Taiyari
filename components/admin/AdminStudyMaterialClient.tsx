'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit3, 
  X, 
  Download, 
  Eye, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  RefreshCw,
  Search,
  ExternalLink
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { StudyMaterial, Exam, Subject, Topic } from '@/lib/types';
import { ExamTaxonomySelector } from '@/components/admin/ExamTaxonomySelector';
import { getTaxonomyLineage } from '@/lib/taxonomy';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';
import { isBrokenStorageLink, isStudyFilePath, studyMaterialFileUrl } from '@/lib/study-materials/fileLink';

export default function AdminStudyMaterialClient() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExamFilter, setSelectedExamFilter] = useState('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');
  const [selectedClassificationFilter, setSelectedClassificationFilter] = useState<'all' | 'classified' | 'unclassified'>('all');

  // Notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReplaceModalOpen, setIsReplaceModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<StudyMaterial | null>(null);
  const [replacingMaterial, setReplacingMaterial] = useState<StudyMaterial | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resourceType, setResourceType] = useState<'pdf' | 'notes' | 'formula_sheet' | 'capsule' | 'syllabus_pdf'>('formula_sheet');
  const [examId, setExamId] = useState('');
  const [stageId, setStageId] = useState<string | null>(null);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [examTopicId, setExamTopicId] = useState<string | null>(null);
  const [subtopicId, setSubtopicId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [isDownloadable, setIsDownloadable] = useState(true);
  const [language, setLanguage] = useState<'en' | 'hi'>('en');

  // Replace File State
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const showNotification = (msg: string, isError: boolean = false) => {
    if (isError) {
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } else {
      setActionSuccess(msg);
      setTimeout(() => setActionSuccess(null), 4000);
    }
  };

  const loadData = async () => {
    try {
      const [mRes, eRes, sRes, tRes] = await Promise.all([
        supabase.from('study_materials')
          .select('*, exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), subject:subjects(*), topic:topics(*)')
          .order('created_at', { ascending: false }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
      ]);

      if (mRes.data) setMaterials(mRes.data);
      if (eRes.data) {
        setExams(launchedExamsOnly(eRes.data));
        if (!examId && eRes.data.length > 0) setExamId(eRes.data[0].id);
      }
      if (sRes.data) {
        setSubjects(sRes.data);
        if (!subjectId && sRes.data.length > 0) setSubjectId(sRes.data[0].id);
      }
      if (tRes.data) setTopics(tRes.data);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load study materials', true);
    } finally {
      setLoading(false);
    }
  };

  const openCreateOrEditModal = async (material?: StudyMaterial) => {
    if (material) {
      setEditingMaterial(material);
      setTitle(material.title);
      setSlug(material.slug);
      setDescription(material.description || '');
      setFileUrl(material.file_url || '');
      setSelectedFile(null);
      setResourceType(material.resource_type || 'formula_sheet');
      setSubjectId(material.subject_id || '');
      setTopicId((material as any).topic_id || '');
      setIsDownloadable(material.is_downloadable !== false);
      setLanguage((material.language as any) || 'en');

      if (material.section_id || material.exam_topic_id) {
        const lineage = await getTaxonomyLineage(material.section_id, material.exam_topic_id);
        if (lineage) {
          setExamId(lineage.examId);
          setStageId(lineage.stageId);
          setSectionId(lineage.sectionId);
          setExamTopicId(lineage.topicId);
          setSubtopicId(lineage.subtopicId);
        } else {
          setExamId(material.exam_id || '');
          setStageId(null);
          setSectionId(material.section_id || null);
          setExamTopicId(material.exam_topic_id || null);
          setSubtopicId(null);
        }
      } else {
        setExamId(material.exam_id || '');
        setStageId(null);
        setSectionId(null);
        setExamTopicId(null);
        setSubtopicId(null);
      }
    } else {
      setEditingMaterial(null);
      setTitle('');
      setSlug('');
      setDescription('');
      setFileUrl('');
      setSelectedFile(null);
      setResourceType('formula_sheet');
      setExamId(exams[0]?.id || '');
      setStageId(null);
      setSectionId(null);
      setExamTopicId(null);
      setSubtopicId(null);
      setSubjectId(subjects[0]?.id || '');
      setTopicId('');
      setIsDownloadable(true);
      setLanguage('en');
    }
    setIsModalOpen(true);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      const generatedSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
      
      let finalFileUrl = fileUrl;
      let finalStoragePath: string | null = editingMaterial?.file_storage_path || null;
      let fileSize: number | null = editingMaterial?.file_size_bytes ?? null;
      let uploadedPath: string | null = null;

      // Direct Upload to Supabase Storage if new file selected
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        finalStoragePath = `study-materials/${Date.now()}-${generatedSlug}.${fileExt}`;
        fileSize = selectedFile.size;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(finalStoragePath, selectedFile, {
            upsert: true,
          });
        if (uploadError) throw new Error(`The file could not be uploaded: ${uploadError.message}`);

        uploadedPath = finalStoragePath;
        finalFileUrl = studyMaterialFileUrl(generatedSlug);
      } else if (isStudyFilePath(finalStoragePath) && (isBrokenStorageLink(finalFileUrl) || finalFileUrl.startsWith('/api/study-materials/'))) {
        // Repairs a link the earlier form saved, and follows a changed slug
        finalFileUrl = studyMaterialFileUrl(generatedSlug);
      }

      if (!finalFileUrl) throw new Error('Choose a file to upload.');

      const payload: any = {
        title,
        slug: generatedSlug,
        description,
        file_url: finalFileUrl,
        file_storage_path: finalStoragePath,
        storage_bucket: 'documents',
        file_size_bytes: fileSize,
        resource_type: resourceType,
        exam_id: examId || null,
        section_id: sectionId || null,
        exam_topic_id: subtopicId || examTopicId || null,
        subject_id: subjectId || null,
        topic_id: topicId || null,
        language,
        is_downloadable: isDownloadable,
        updated_at: new Date().toISOString(),
      };

      if (editingMaterial) {
        const { error } = await supabase.from('study_materials').update(payload).eq('id', editingMaterial.id);
        if (error) {
          if (uploadedPath) await supabase.storage.from('documents').remove([uploadedPath]);
          throw error;
        }
        showNotification(`Resource "${title}" updated successfully!`);
      } else {
        const { error } = await supabase.from('study_materials').insert({
          ...payload,
          download_count: 0,
        });
        if (error) {
          if (uploadedPath) await supabase.storage.from('documents').remove([uploadedPath]);
          throw error;
        }
        showNotification(`New study material resource published!`);
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save study material', true);
    } finally {
      setIsUploading(false);
    }
  };

  // Replace PDF File Handler
  const openReplaceModal = (material: StudyMaterial) => {
    setReplacingMaterial(material);
    setReplacementFile(null);
    setIsReplaceModalOpen(true);
  };

  const handleExecuteReplaceFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replacingMaterial || !replacementFile) return;

    setIsUploading(true);
    try {
      const fileExt = replacementFile.name.split('.').pop();
      const newStoragePath = `study-materials/${Date.now()}-${replacingMaterial.slug}.${fileExt}`;

      // 1. Upload new file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(newStoragePath, replacementFile, {
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // 2. Point the record at the new file
      const { error: updateError } = await supabase
        .from('study_materials')
        .update({
          file_url: studyMaterialFileUrl(replacingMaterial.slug),
          file_storage_path: newStoragePath,
          storage_bucket: 'documents',
          file_size_bytes: replacementFile.size,
          updated_at: new Date().toISOString(),
        })
        .eq('id', replacingMaterial.id);

      if (updateError) {
        await supabase.storage.from('documents').remove([newStoragePath]);
        throw updateError;
      }

      // 3. Only now is the old file unused
      if (replacingMaterial.file_storage_path) {
        await supabase.storage.from('documents').remove([replacingMaterial.file_storage_path]);
      }

      showNotification(`File replaced successfully for "${replacingMaterial.title}"!`);
      setIsReplaceModalOpen(false);
      setReplacingMaterial(null);
      setReplacementFile(null);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to replace file', true);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteMaterial = async (item: StudyMaterial) => {
    if (!confirm(`Are you sure you want to delete "${item.title}"? The PDF file in storage will also be removed.`)) return;
    try {
      // 1. Delete from PostgreSQL
      const { error: dbErr } = await supabase.from('study_materials').delete().eq('id', item.id);
      if (dbErr) throw dbErr;

      // 2. Delete from Supabase Storage
      if (item.file_storage_path) {
        await supabase.storage.from('documents').remove([item.file_storage_path]);
      }

      showNotification(`"${item.title}" deleted.`);
      setMaterials((prev) => prev.filter((m) => m.id !== item.id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete resource', true);
    }
  };

  const filteredMaterials = materials.filter((m) => {
    const matchExam = selectedExamFilter === 'all' || m.exam_id === selectedExamFilter;
    const matchSub = selectedSubjectFilter === 'all' || m.subject_id === selectedSubjectFilter;
    const matchType = selectedTypeFilter === 'all' || m.resource_type === selectedTypeFilter;
    const isClassified = !!(m.exam_id && m.section_id);
    const matchClass = selectedClassificationFilter === 'all' || 
      (selectedClassificationFilter === 'classified' ? isClassified : !isClassified);
    const matchSearch = searchQuery === '' || 
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchExam && matchSub && matchType && matchClass && matchSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Study Materials & Notes Manager</h1>
          <p className="text-xs text-slate-500">
            Upload PDF booklets to Supabase Cloud Storage, update metadata, replace files, and manage download permissions.
          </p>
        </div>

        <button
          onClick={() => openCreateOrEditModal()}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center space-x-1.5 shrink-0 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Study Resource</span>
        </button>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search PDF booklet title or topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="w-full md:w-44">
            <select
              value={selectedExamFilter}
              onChange={(e) => setSelectedExamFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              <option value="all">All Exams</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>

          {subjects.length > 0 && (
            <div className="w-full md:w-44">
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="w-full md:w-40">
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              <option value="all">All Resource Types</option>
              <option value="formula_sheet">Formula Sheets</option>
              <option value="capsule">GK Capsules</option>
              <option value="notes">Subject Notes</option>
              <option value="pdf">Official PDFs</option>
            </select>
          </div>

          <div className="w-full md:w-44">
            <select
              value={selectedClassificationFilter}
              onChange={(e) => setSelectedClassificationFilter(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              <option value="all">All Classification</option>
              <option value="classified">Classified Only</option>
              <option value="unclassified">⚠️ Unclassified Backlog</option>
            </select>
          </div>

        </div>
      </div>

      {/* Materials List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading study materials...</div>
      ) : filteredMaterials.length > 0 ? (
        <div className="space-y-3">
          {filteredMaterials.map((m) => (
            <div
              key={m.id}
              className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-2 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold uppercase text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                      {m.resource_type.replace('_', ' ')}
                    </span>
                    {m.section ? (
                      <>
                        <span className="text-slate-400">•</span>
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                          {m.exam?.name || 'Exam'}
                        </span>
                        <span className="font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                          {m.section.stage ? `${m.section.stage.name} • ${m.section.name}` : m.section.name}
                        </span>
                        {m.exam_topic && (
                          <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {m.exam_topic.name}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          ⚠️ Unclassified Backlog
                        </span>
                        {m.subject && (
                          <>
                            <span className="text-slate-400">•</span>
                            <span className="font-bold text-slate-700">{m.subject.name}</span>
                          </>
                        )}
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 font-semibold">{m.exam?.name || 'Unlinked Exam'}</span>
                      </>
                    )}
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500 font-medium">
                      {m.file_size_bytes ? `${(m.file_size_bytes / (1024 * 1024)).toFixed(2)} MB` : '2.5 MB'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{m.title}</h3>
                  {m.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">{m.description}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-1.5 shrink-0">
                  <a
                    href={m.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition-colors"
                    title="View PDF Online"
                  >
                    <Eye className="w-4 h-4" />
                  </a>

                  <button
                    onClick={() => openReplaceModal(m)}
                    className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl transition-colors flex items-center space-x-1 text-xs font-bold"
                    title="Replace PDF File"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => openCreateOrEditModal(m)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
                    title="Edit Metadata"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteMaterial(m)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Delete Resource"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-2">
          <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
          <p>No study materials found.</p>
        </div>
      )}

      {/* --- CREATE / EDIT METADATA MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingMaterial ? 'Edit Study Resource Metadata' : 'Upload Study Resource to Storage'}
              </h3>
              <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <form onSubmit={handleSaveMaterial} className="space-y-3.5 text-xs">
              
              <div>
                <label className="font-bold text-slate-700 block mb-1">Resource Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Quantitative Aptitude Complete Geometry Formula Handbook"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>

              {!editingMaterial && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Upload PDF Document</label>
                  <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 text-center space-y-2 hover:border-emerald-500 transition-colors">
                    <UploadCloud className="w-8 h-8 text-slate-400 mx-auto" />
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setSelectedFile(e.target.files[0]);
                        }
                      }}
                      className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                    />
                    {selectedFile && (
                      <div className="text-[11px] font-bold text-emerald-700 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Resource Type</label>
                  <select
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    <option value="formula_sheet">Formula Sheet</option>
                    <option value="capsule">GK Capsule</option>
                    <option value="notes">Subject Notes</option>
                    <option value="pdf">Official PDF</option>
                    <option value="syllabus_pdf">Syllabus PDF</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <ExamTaxonomySelector
                  exams={exams}
                  selectedExamId={examId}
                  selectedStageId={stageId}
                  selectedSectionId={sectionId}
                  selectedTopicId={examTopicId}
                  selectedSubtopicId={subtopicId}
                  allowEntireSection={true}
                  onChange={(vals) => {
                    setExamId(vals.examId);
                    setStageId(vals.stageId);
                    setSectionId(vals.sectionId);
                    setExamTopicId(vals.topicId);
                    setSubtopicId(vals.subtopicId);
                  }}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description / Chapters Covered</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summary of topics, formulas, and revision shortcuts..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="downloadableToggle"
                  checked={isDownloadable}
                  onChange={(e) => setIsDownloadable(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600"
                />
                <label htmlFor="downloadableToggle" className="font-bold text-slate-700 cursor-pointer">
                  Allow Student PDF Download
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-500/20"
                >
                  {isUploading ? 'Uploading...' : 'Save Resource'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* --- REPLACE FILE MODAL --- */}
      {isReplaceModalOpen && replacingMaterial && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Replace PDF Document</h3>
                <p className="text-xs text-slate-500 truncate max-w-xs">{replacingMaterial.title}</p>
              </div>
              <button onClick={() => setIsReplaceModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <form onSubmit={handleExecuteReplaceFile} className="space-y-4 text-xs">
              <div className="p-4 border-2 border-dashed border-emerald-300 rounded-2xl bg-emerald-50/50 text-center space-y-2">
                <RefreshCw className="w-8 h-8 text-emerald-600 mx-auto" />
                <div className="font-bold text-slate-800">Select replacement PDF file</div>
                <input
                  type="file"
                  required
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setReplacementFile(e.target.files[0]);
                    }
                  }}
                  className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
                />
                {replacementFile && (
                  <div className="text-[11px] font-bold text-emerald-800">
                    Selected: {replacementFile.name} ({(replacementFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-500">
                This will replace the storage file and immediately serve the new revision to all students.
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsReplaceModalOpen(false)}
                  className="px-4 py-2 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !replacementFile}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-500/20 disabled:opacity-50"
                >
                  {isUploading ? 'Replacing File...' : 'Commit File Replacement'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
