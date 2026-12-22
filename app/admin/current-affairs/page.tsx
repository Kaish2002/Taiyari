'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  X, 
  Play, 
  Calendar, 
  Clock, 
  Tag, 
  Video, 
  ExternalLink,
  AlertCircle,
  Eye,
  Search,
  FileText,
  Zap,
  Layers,
  Award,
  BookOpen,
  HelpCircle,
  UploadCloud,
  Check
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { CurrentAffairsItem, CurrentAffairsDay } from '@/lib/types';
import { formatDate } from '@/lib/utils/formatters';
import { attachAnswers, QUESTION_BROWSER_COLUMNS } from '@/lib/admin/browserColumns';

// Typed as '*' so the (untyped) Supabase client returns rows as any.
const QUIZ_WITH_QUESTIONS_SELECT = `*, quiz_questions:current_affairs_quiz_questions(question_order, question:questions(${QUESTION_BROWSER_COLUMNS}, options:question_options(*)))` as '*';

interface QuizQuestionItem {
  id?: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  category: string;
}

const SOURCE_PRESETS = [
  'PIB New Delhi (Press Information Bureau)',
  'The Hindu & Indian Express Editorial',
  'Official Examination Authority / UPSC / SSC',
  'Ministry of Information & Broadcasting',
  'National Gazette & Rajya Sabha TV',
  'Editorial & Research Team',
];

export default function AdminCurrentAffairsPage() {
  const [activeTab, setActiveTab] = useState<'days' | 'articles' | 'quizzes'>('days');

  // Days & Articles state
  const [days, setDays] = useState<CurrentAffairsDay[]>([]);
  const [items, setItems] = useState<CurrentAffairsItem[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Notifications & Modal Errors
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);
  const [dayModalError, setDayModalError] = useState<string | null>(null);
  const [articleModalError, setArticleModalError] = useState<string | null>(null);
  const [quizModalError, setQuizModalError] = useState<string | null>(null);

  // Day Modal State
  const [isDayModalOpen, setIsDayModalOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<CurrentAffairsDay | null>(null);
  const [dayDate, setDayDate] = useState(new Date().toISOString().split('T')[0]);
  const [dayTitle, setDayTitle] = useState('');
  const [dayDesc, setDayDesc] = useState('');
  const [dayVideoUrl, setDayVideoUrl] = useState('');
  const [dayVideoThumb, setDayVideoThumb] = useState('');
  const [dayVideoDur, setDayVideoDur] = useState('22 min');
  const [dayPdfUrl, setDayPdfUrl] = useState('');
  const [daySource, setDaySource] = useState('PIB New Delhi (Press Information Bureau)');
  const [dayDownloadsCount, setDayDownloadsCount] = useState<number>(0);
  const [dayLanguage, setDayLanguage] = useState('English & Hindi');
  const [dayFileSizeMb, setDayFileSizeMb] = useState<number>(3.2);
  const [dayHighlights, setDayHighlights] = useState<string[]>([]);
  const [newHighlight, setNewHighlight] = useState('');
  const [dayStatus, setDayStatus] = useState<'published' | 'draft'>('published');

  // Article Modal State
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<CurrentAffairsItem | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artSlug, setArtSlug] = useState('');
  const [artCategory, setArtCategory] = useState('Economy & Banking');
  const [artDate, setArtDate] = useState(new Date().toISOString().split('T')[0]);
  const [artSummary, setArtSummary] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artImportance, setArtImportance] = useState('');
  const [artSource, setArtSource] = useState('PIB New Delhi');
  const [artExamTags, setArtExamTags] = useState<string[]>(['UPSC', 'SSC', 'CUET', 'NEET']);
  const [artVideoUrl, setArtVideoUrl] = useState('');

  // Daily Quiz Manager Modal & State
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [quizDate, setQuizDate] = useState(new Date().toISOString().split('T')[0]);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionItem[]>([]);
  const [quizBulkText, setQuizBulkText] = useState('');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  
  // Single Question Input State
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [qExp, setQExp] = useState('');
  const [qCategory, setQCategory] = useState('Current Affairs');

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [daysRes, caRes, quizRes] = await Promise.all([
        supabase.from('current_affairs_days').select('*').order('date', { ascending: false }),
        supabase.from('current_affairs').select('*').order('published_date', { ascending: false }),
        supabase.from('current_affairs_quizzes').select('*, quiz_questions:current_affairs_quiz_questions(id)').order('quiz_date', { ascending: false }),
      ]);

      if (daysRes.data) setDays(daysRes.data);
      if (caRes.data) setItems(caRes.data);
      if (quizRes.data) setQuizzes(quizRes.data);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load current affairs data', true);
    } finally {
      setLoading(false);
    }
  };

  // Open Day Modal
  const openDayModal = (d?: CurrentAffairsDay) => {
    setDayModalError(null);
    if (d) {
      setEditingDay(d);
      setDayDate(d.date);
      setDayTitle(d.title);
      setDayDesc(d.description || '');
      setDayVideoUrl(d.video_url || '');
      setDayVideoThumb(d.video_thumbnail || '');
      setDayVideoDur(d.video_duration || '22 min');
      setDayPdfUrl(d.pdf_url || '');
      setDaySource(d.source || 'PIB New Delhi (Press Information Bureau)');
      setDayDownloadsCount(d.downloads_count || 0);
      setDayLanguage(d.language || 'English & Hindi');
      setDayFileSizeMb(d.file_size_bytes ? Number((d.file_size_bytes / (1024 * 1024)).toFixed(1)) : 3.2);
      setDayHighlights(d.highlights || []);
      setDayStatus(d.status === 'draft' ? 'draft' : 'published');
    } else {
      setEditingDay(null);
      const today = new Date().toISOString().split('T')[0];
      setDayDate(today);
      setDayTitle(`Daily Current Affairs — ${today}`);
      setDayDesc('Complete daily exam-focused coverage of national and international developments.');
      setDayVideoUrl('');
      setDayVideoThumb('');
      setDayVideoDur('22 min');
      setDayPdfUrl('');
      setDaySource('PIB New Delhi (Press Information Bureau)');
      setDayDownloadsCount(0);
      setDayLanguage('English & Hindi');
      setDayFileSizeMb(3.2);
      setDayHighlights([
        '1. RBI Regulatory & Credit Framework Update',
        '2. ISRO Commercial Launch Missions',
        '3. National Infrastructure & Cabinet Approvals',
      ]);
      setDayStatus('published');
    }
    setNewHighlight('');
    setIsDayModalOpen(true);
  };

  // Save Day Package
  const handleSaveDay = async (e: React.FormEvent) => {
    e.preventDefault();
    setDayModalError(null);
    setSaving(true);
    try {
      if (!dayTitle.trim()) {
        throw new Error('Please provide a title for the daily package.');
      }
      if (!dayDate) {
        throw new Error('Please select a valid target date.');
      }

      const fileSizeBytes = Math.round(Number(dayFileSizeMb || 3.2) * 1024 * 1024);

      const payload = {
        date: dayDate,
        title: dayTitle.trim(),
        description: dayDesc.trim() || null,
        video_url: dayVideoUrl.trim() || null,
        video_thumbnail: dayVideoThumb.trim() || null,
        video_duration: dayVideoDur.trim() || '22 min',
        pdf_url: dayPdfUrl.trim() || null,
        source: daySource.trim() || 'PIB New Delhi',
        downloads_count: Number(dayDownloadsCount) || 0,
        language: dayLanguage || 'English & Hindi',
        file_size_bytes: fileSizeBytes,
        video_available: !!dayVideoUrl.trim(),
        pdf_available: !!dayPdfUrl.trim(),
        quiz_available: true,
        highlights: dayHighlights,
        status: dayStatus,
        published: dayStatus === 'published',
        updated_at: new Date().toISOString(),
      };

      if (editingDay) {
        const { error } = await supabase.from('current_affairs_days').update(payload).eq('id', editingDay.id);
        if (error) throw error;
        showNotification('Day package updated successfully!');
      } else {
        const { error } = await supabase.from('current_affairs_days').upsert([payload], { onConflict: 'date' });
        if (error) throw error;
        showNotification(`Daily content published for ${dayDate}!`);
      }

      setIsDayModalOpen(false);
      loadAllData();
    } catch (err: any) {
      setDayModalError(err.message || 'Failed to save daily content');
      showNotification(err.message || 'Failed to save daily content', true);
    } finally {
      setSaving(false);
    }
  };

  // Delete Day
  const handleDeleteDay = async (id: string, date: string) => {
    if (!confirm(`Are you sure you want to delete daily content for ${date}?`)) return;
    try {
      const { error } = await supabase.from('current_affairs_days').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Daily package for ${date} deleted.`);
      setDays((prev) => prev.filter((d) => d.id !== id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete day', true);
    }
  };

  // Open Article Modal
  const openArticleModal = (art?: CurrentAffairsItem) => {
    setArticleModalError(null);
    if (art) {
      setEditingArticle(art);
      setArtTitle(art.title);
      setArtSlug(art.slug);
      setArtCategory(art.category);
      setArtDate(art.published_date);
      setArtSummary(art.summary || '');
      setArtContent(art.content);
      setArtImportance(art.importance || '');
      setArtSource(art.source || 'PIB / The Hindu');
      setArtExamTags(art.exam_tags || ['UPSC', 'SSC', 'CUET', 'NEET']);
      setArtVideoUrl(art.youtube_url || '');
    } else {
      setEditingArticle(null);
      setArtTitle('');
      setArtSlug('');
      setArtCategory('Economy & Banking');
      setArtDate(new Date().toISOString().split('T')[0]);
      setArtSummary('');
      setArtContent('');
      setArtImportance('Crucial for General Awareness & Mains analytical questions.');
      setArtSource('PIB New Delhi');
      setArtExamTags(['UPSC', 'SSC', 'CUET', 'NEET']);
      setArtVideoUrl('');
    }
    setIsArticleModalOpen(true);
  };

  // Save Article
  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setArticleModalError(null);
    setSaving(true);
    try {
      const generatedSlug = artSlug || artTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
      const payload = {
        title: artTitle.trim(),
        slug: generatedSlug,
        category: artCategory,
        published_date: artDate,
        summary: artSummary.trim() || null,
        content: artContent.trim(),
        importance: artImportance.trim() || null,
        source: artSource.trim() || 'PIB',
        exam_tags: artExamTags,
        youtube_url: artVideoUrl.trim() || null,
        status: 'published',
        updated_at: new Date().toISOString(),
      };

      if (editingArticle) {
        const { error } = await supabase.from('current_affairs').update(payload).eq('id', editingArticle.id);
        if (error) throw error;
        showNotification('Article updated successfully!');
      } else {
        const { error } = await supabase.from('current_affairs').insert([payload]);
        if (error) throw error;
        showNotification('Article published successfully!');
      }

      setIsArticleModalOpen(false);
      loadAllData();
    } catch (err: any) {
      setArticleModalError(err.message || 'Failed to save article');
      showNotification(err.message || 'Failed to save article', true);
    } finally {
      setSaving(false);
    }
  };

  // =========================================================================
  // QUIZ MANAGER FUNCTIONS (Requirement 3: Create Question in CA Section)
  // =========================================================================
  const openQuizModalForDate = async (targetDate: string) => {
    setQuizModalError(null);
    setQuizDate(targetDate);
    setQuizTitle(`Daily 10-Question Retention Quiz — ${targetDate}`);
    setQuizQuestions([]);
    setShowBulkPaste(false);
    setQuizBulkText('');

    // Fetch existing quiz questions for this date
    try {
      const { data: quizData } = await supabase
        .from('current_affairs_quizzes')
        .select(QUIZ_WITH_QUESTIONS_SELECT)
        .eq('quiz_date', targetDate)
        .maybeSingle();

      if (quizData && quizData.quiz_questions && quizData.quiz_questions.length > 0) {
        await attachAnswers(quizData.quiz_questions.map((l: any) => l.question));
        const sorted = [...quizData.quiz_questions].sort((a, b) => (a.question_order || 0) - (b.question_order || 0));
        const mapped: QuizQuestionItem[] = sorted.map((qq: any) => {
          const q = qq.question;
          const opts = q?.options || [];
          const optA = opts.find((o: any) => o.option_key === 'A')?.option_text || '';
          const optB = opts.find((o: any) => o.option_key === 'B')?.option_text || '';
          const optC = opts.find((o: any) => o.option_key === 'C')?.option_text || '';
          const optD = opts.find((o: any) => o.option_key === 'D')?.option_text || '';
          return {
            id: q?.id,
            question_text: q?.question_text || '',
            option_a: optA,
            option_b: optB,
            option_c: optC,
            option_d: optD,
            correct_option: (['A', 'B', 'C', 'D'].includes(q?.correct_option) ? q.correct_option : 'A') as 'A' | 'B' | 'C' | 'D',
            explanation: q?.explanation || '',
            category: q?.source || 'Current Affairs',
          };
        });
        setQuizQuestions(mapped);
        if (quizData.title) setQuizTitle(quizData.title);
      }
    } catch (err) {
      console.error('Error fetching existing quiz:', err);
    }

    setIsQuizModalOpen(true);
  };

  const handleAddSingleQuestion = () => {
    if (!qText.trim() || !qOptA.trim() || !qOptB.trim()) {
      setQuizModalError('Please provide at least Question text, Option A and Option B.');
      return;
    }

    const newItem: QuizQuestionItem = {
      question_text: qText.trim(),
      option_a: qOptA.trim(),
      option_b: qOptB.trim(),
      option_c: qOptC.trim() || 'None of the above',
      option_d: qOptD.trim() || 'All of the above',
      correct_option: qCorrect,
      explanation: qExp.trim() || 'Correct answer verified from official daily current affairs release.',
      category: qCategory.trim() || 'Current Affairs',
    };

    setQuizQuestions((prev) => [...prev, newItem]);
    setQText('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrect('A');
    setQExp('');
    setQuizModalError(null);
  };

  const handleParseBulkQuizText = () => {
    if (!quizBulkText.trim()) return;

    try {
      const blocks = quizBulkText.split(/\n\s*\n/);
      const parsed: QuizQuestionItem[] = [];

      for (const block of blocks) {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (lines.length < 3) continue;

        let qText = '';
        let optA = '', optB = '', optC = '', optD = '';
        let correct: 'A' | 'B' | 'C' | 'D' = 'A';
        let exp = '';

        for (const line of lines) {
          if (/^(Q\d*[:.]|\d+[:.])/i.test(line)) {
            qText = line.replace(/^(Q\d*[:.]|\d+[:.])\s*/i, '');
          } else if (/^[\(\[]?A[\)\]:.]/i.test(line)) {
            optA = line.replace(/^[\(\[]?A[\)\]:.]\s*/i, '');
          } else if (/^[\(\[]?B[\)\]:.]/i.test(line)) {
            optB = line.replace(/^[\(\[]?B[\)\]:.]\s*/i, '');
          } else if (/^[\(\[]?C[\)\]:.]/i.test(line)) {
            optC = line.replace(/^[\(\[]?C[\)\]:.]\s*/i, '');
          } else if (/^[\(\[]?D[\)\]:.]/i.test(line)) {
            optD = line.replace(/^[\(\[]?D[\)\]:.]\s*/i, '');
          } else if (/^(Ans|Answer|Correct)[:.]/i.test(line)) {
            const letter = line.replace(/^(Ans|Answer|Correct)[:.]\s*/i, '').toUpperCase();
            if (['A', 'B', 'C', 'D'].includes(letter.charAt(0))) {
              correct = letter.charAt(0) as 'A' | 'B' | 'C' | 'D';
            }
          } else if (/^(Exp|Explanation|Solution)[:.]/i.test(line)) {
            exp = line.replace(/^(Exp|Explanation|Solution)[:.]\s*/i, '');
          } else if (!qText) {
            qText = line;
          }
        }

        if (qText && optA && optB) {
          parsed.push({
            question_text: qText,
            option_a: optA,
            option_b: optB,
            option_c: optC || 'None of the above',
            option_d: optD || 'All of the above',
            correct_option: correct,
            explanation: exp || 'Official daily current affairs factual answer.',
            category: 'Current Affairs',
          });
        }
      }

      if (parsed.length > 0) {
        setQuizQuestions((prev) => [...prev, ...parsed]);
        setQuizBulkText('');
        setShowBulkPaste(false);
        showNotification(`Parsed and added ${parsed.length} questions!`);
      } else {
        setQuizModalError('Could not parse questions. Please check the formatting example.');
      }
    } catch (err: any) {
      setQuizModalError('Failed to parse text: ' + err.message);
    }
  };

  const handleSaveQuizToDatabase = async () => {
    if (quizQuestions.length === 0) {
      setQuizModalError('Please add at least 1 question to the daily quiz.');
      return;
    }

    setSaving(true);
    setQuizModalError(null);

    try {
      const slug = `daily-quiz-${quizDate}`;
      const title = quizTitle || `Daily Current Affairs Quiz — ${quizDate}`;

      // 1. Upsert Quiz
      const { data: quizData, error: qErr } = await supabase
        .from('current_affairs_quizzes')
        .upsert([{
          title,
          slug,
          quiz_date: quizDate,
          questions_count: quizQuestions.length,
          duration_minutes: 10,
        }], { onConflict: 'quiz_date' })
        .select()
        .single();

      if (qErr) throw qErr;

      const quizId = quizData.id;

      // 2. Delete existing linkages for this quiz
      await supabase.from('current_affairs_quiz_questions').delete().eq('quiz_id', quizId);

      // 3. Insert/Upsert each Question and its Options
      for (let i = 0; i < quizQuestions.length; i++) {
        const item = quizQuestions[i];

        const { data: savedQ, error: insErr } = await supabase
          .from('questions')
          .insert([{
            question_text: item.question_text,
            explanation: item.explanation,
            correct_option: item.correct_option,
            difficulty: 'moderate',
            question_type: 'single_choice',
            language: 'en',
            source: `Daily CA Quiz — ${quizDate}`,
            status: 'published',
            marks: 1.0,
            negative_marks: 0.25,
          }])
          .select('id')
          .single();

        if (insErr) throw insErr;

        const qId = savedQ.id;

        // Insert Options
        const optionsPayload = [
          { question_id: qId, option_key: 'A', option_text: item.option_a },
          { question_id: qId, option_key: 'B', option_text: item.option_b },
          { question_id: qId, option_key: 'C', option_text: item.option_c },
          { question_id: qId, option_key: 'D', option_text: item.option_d },
        ];

        await supabase.from('question_options').insert(optionsPayload);

        // Link to Quiz
        await supabase.from('current_affairs_quiz_questions').insert([{
          quiz_id: quizId,
          question_id: qId,
          question_order: i + 1,
        }]);
      }

      // 4. Mark quiz_available: true on current_affairs_days
      await supabase
        .from('current_affairs_days')
        .update({ quiz_available: true, updated_at: new Date().toISOString() })
        .eq('date', quizDate);

      showNotification(`Saved ${quizQuestions.length} quiz questions for ${quizDate}!`);
      setIsQuizModalOpen(false);
      loadAllData();
    } catch (err: any) {
      console.error('Error saving quiz:', err);
      setQuizModalError(err.message || 'Failed to save quiz questions');
      showNotification(err.message || 'Failed to save quiz', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-600" />
            <span>Current Affairs Daily Publishing Hub</span>
          </h1>
          <p className="text-xs text-slate-500">
            Publish daily date packages (Video + PDF + 10-Q Quiz + Highlights) and individual exam-tagged news updates.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => openDayModal()}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Date Capsule</span>
          </button>

          <button
            onClick={() => openQuizModalForDate(new Date().toISOString().split('T')[0])}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Zap className="w-4 h-4" />
            <span>Create Daily Quiz (10-Q)</span>
          </button>

          <button
            onClick={() => openArticleModal()}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Article</span>
          </button>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-3 text-xs font-bold">
        <button
          onClick={() => setActiveTab('days')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'days' ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Daily Date Packages ({days.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('quizzes')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'quizzes' ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Daily 10-Q Quizzes ({quizzes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('articles')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'articles' ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Individual Articles ({items.length})</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. DAILY DATE PACKAGES TABLE */}
      {/* ========================================================================= */}
      {activeTab === 'days' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading daily current affairs packages...</div>
          ) : days.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-3">Title & Source</th>
                    <th className="py-3 px-3">Video Status</th>
                    <th className="py-3 px-3">PDF & Real Downloads</th>
                    <th className="py-3 px-3">Daily Quiz (10-Q)</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {days.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                        {d.date}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 line-clamp-1">{d.title}</div>
                        <div className="text-[11px] text-purple-700 font-medium">Source: {d.source || 'PIB / The Hindu'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          d.video_available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {d.video_available ? '✓ Video Ready' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            d.pdf_available ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-400'
                          }`}>
                            {d.pdf_available ? '✓ PDF Ready' : 'Pending'}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {typeof d.downloads_count === 'number' ? d.downloads_count.toLocaleString() : 0} real downloads
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          onClick={() => openQuizModalForDate(d.date)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-[11px] flex items-center space-x-1"
                        >
                          <Zap className="w-3 h-3 text-amber-600" />
                          <span>Manage Quiz</span>
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700">
                          {d.status || 'Published'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => openDayModal(d)}
                          className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg inline-flex"
                          title="Edit Day Capsule"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteDay(d.id, d.date)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg inline-flex"
                          title="Delete Day"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">No daily packages created yet. Click &quot;Create Date Capsule&quot;.</div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. DAILY 10-Q QUIZZES TAB */}
      {/* ========================================================================= */}
      {activeTab === 'quizzes' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900">Daily Current Affairs Retention Quizzes (10-Q)</h3>
              <p className="text-xs text-slate-500">Manage interactive MCQ sets connected directly to daily capsules.</p>
            </div>
            <button
              onClick={() => openQuizModalForDate(new Date().toISOString().split('T')[0])}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create / Edit Quiz for Date</span>
            </button>
          </div>

          {quizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {quizzes.map((q) => (
                <div key={q.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black uppercase">
                      {q.quiz_date}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {q.questions_count || 10} Questions
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{q.title}</h4>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                    <span className="text-slate-500">10 Mins Duration</span>
                    <button
                      onClick={() => openQuizModalForDate(q.quiz_date)}
                      className="text-purple-600 font-bold hover:text-purple-800 flex items-center space-x-1"
                    >
                      <span>Edit Questions</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              No date-specific quizzes published yet. Click &quot;Create / Edit Quiz for Date&quot; above to add your first 10-Q set.
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. INDIVIDUAL ARTICLES TABLE */}
      {/* ========================================================================= */}
      {activeTab === 'articles' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {items.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black">
                  <tr>
                    <th className="py-3 px-4">Headline</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Target Exams</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {items.map((art) => (
                    <tr key={art.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 max-w-xs truncate">
                        {art.title}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-lg bg-purple-50 text-purple-700 font-extrabold text-[10px]">
                          {art.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-600">
                        {art.published_date}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {art.exam_tags?.map((t) => (
                            <span key={t} className="px-1.5 py-0.5 bg-slate-100 rounded text-[9px] font-bold text-slate-700">
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => openArticleModal(art)}
                          className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg inline-flex"
                          title="Edit Article"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">No individual articles found.</div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* DAY CAPSULE MODAL */}
      {/* ========================================================================= */}
      {isDayModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingDay ? `Edit Date Capsule (${editingDay.date})` : 'Publish New Daily Date Package'}
              </h3>
              <button onClick={() => setIsDayModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            {dayModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{dayModalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveDay} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Date *</label>
                  <input
                    type="date"
                    required
                    value={dayDate}
                    onChange={(e) => setDayDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-purple-700"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Video Duration</label>
                  <input
                    type="text"
                    value={dayVideoDur}
                    onChange={(e) => setDayVideoDur(e.target.value)}
                    placeholder="e.g. 22 min"
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={dayTitle}
                  onChange={(e) => setDayTitle(e.target.value)}
                  placeholder="e.g. Daily Current Affairs — 28 August 2026"
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                />
              </div>

              {/* Source Preset Selector & Custom Input (Requirement 2) */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Official Source *</label>
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {SOURCE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDaySource(preset)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        daySource === preset 
                          ? 'bg-purple-600 text-white border-purple-600 shadow-2xs' 
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={daySource}
                  onChange={(e) => setDaySource(e.target.value)}
                  placeholder="Or type custom official source..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">YouTube Masterclass URL</label>
                  <input
                    type="text"
                    value={dayVideoUrl}
                    onChange={(e) => setDayVideoUrl(e.target.value)}
                    placeholder="https://youtu.be/..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Daily PDF Download URL</label>
                  <input
                    type="text"
                    value={dayPdfUrl}
                    onChange={(e) => setDayPdfUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              {/* Real Downloads, Language & File Size Controls (Requirement 2) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Real Download Count</label>
                  <input
                    type="number"
                    min="0"
                    value={dayDownloadsCount}
                    onChange={(e) => setDayDownloadsCount(Number(e.target.value))}
                    placeholder="0"
                    className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Document Language</label>
                  <select
                    value={dayLanguage}
                    onChange={(e) => setDayLanguage(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 font-semibold"
                  >
                    <option value="English & Hindi">English & Hindi</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">File Size (MB)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={dayFileSizeMb}
                    onChange={(e) => setDayFileSizeMb(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Video Thumbnail Image URL</label>
                <input
                  type="text"
                  value={dayVideoThumb}
                  onChange={(e) => setDayVideoThumb(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              {/* Highlights manager */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Today&apos;s Highlights List</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newHighlight.trim()) {
                          setDayHighlights((prev) => [...prev, newHighlight.trim()]);
                          setNewHighlight('');
                        }
                      }
                    }}
                    placeholder="e.g. 1. RBI Monetary Policy Committee Announcements"
                    className="flex-1 p-2 rounded-xl border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newHighlight.trim()) {
                        setDayHighlights((prev) => [...prev, newHighlight.trim()]);
                        setNewHighlight('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-purple-600 text-white font-bold"
                  >
                    Add
                  </button>
                </div>

                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {dayHighlights.map((hl, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="font-medium text-slate-800">{hl}</span>
                      <button
                        type="button"
                        onClick={() => setDayHighlights((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setIsDayModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-md shadow-purple-500/20"
                >
                  {saving ? 'Publishing...' : 'Save & Publish Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DAILY QUIZ CREATOR MODAL (Requirement 3) */}
      {/* ========================================================================= */}
      {isQuizModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-500" />
                  <span>Daily 10-Question Retention Quiz — {quizDate}</span>
                </h3>
                <p className="text-xs text-slate-500">Add, edit, or paste MCQs connected to this date capsule.</p>
              </div>
              <button onClick={() => setIsQuizModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            {quizModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{quizModalError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              
              {/* Left Column: Question Input Form & Bulk Paste Switcher */}
              <div className="lg:col-span-6 space-y-4 border-r lg:pr-5 border-slate-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900 uppercase tracking-wide">
                    {showBulkPaste ? 'Bulk Paste Questions' : 'Add Single Question'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBulkPaste(!showBulkPaste)}
                    className="text-purple-600 font-bold hover:underline"
                  >
                    {showBulkPaste ? '← Switch to Single Input' : '+ Bulk Paste Mode'}
                  </button>
                </div>

                {showBulkPaste ? (
                  <div className="space-y-3">
                    <p className="text-[11px] text-slate-500">
                      Paste 5 to 10 questions. Separate questions with a blank line. Format:
                    </p>
                    <pre className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[10px] text-slate-600 font-mono">
                      {`1. What is the Unified Lending Interface launched by RBI?
A) Cloud Storage
B) Credit Lending Platform
C) Cryptocurrency
D) Tax Calculator
Ans: B
Exp: ULI is designed by RBI for seamless credit flow.`}
                    </pre>
                    <textarea
                      rows={8}
                      value={quizBulkText}
                      onChange={(e) => setQuizBulkText(e.target.value)}
                      placeholder="Paste your questions here..."
                      className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleParseBulkQuizText}
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-xs"
                    >
                      Parse & Add to Quiz
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 bg-slate-50/60 p-4 rounded-2xl border border-slate-200">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Question Text *</label>
                      <textarea
                        rows={2}
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        placeholder="e.g. Which institution launched the Unified Lending Interface (ULI) in 2026?"
                        className="w-full p-2 rounded-xl bg-white border border-slate-200"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Option A *</label>
                        <input
                          type="text"
                          value={qOptA}
                          onChange={(e) => setQOptA(e.target.value)}
                          className="w-full p-1.5 rounded-lg bg-white border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Option B *</label>
                        <input
                          type="text"
                          value={qOptB}
                          onChange={(e) => setQOptB(e.target.value)}
                          className="w-full p-1.5 rounded-lg bg-white border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Option C</label>
                        <input
                          type="text"
                          value={qOptC}
                          onChange={(e) => setQOptC(e.target.value)}
                          className="w-full p-1.5 rounded-lg bg-white border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Option D</label>
                        <input
                          type="text"
                          value={qOptD}
                          onChange={(e) => setQOptD(e.target.value)}
                          className="w-full p-1.5 rounded-lg bg-white border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Correct Answer *</label>
                        <select
                          value={qCorrect}
                          onChange={(e) => setQCorrect(e.target.value as 'A' | 'B' | 'C' | 'D')}
                          className="w-full p-1.5 rounded-lg bg-white border border-slate-200 font-bold text-emerald-700"
                        >
                          <option value="A">Option A</option>
                          <option value="B">Option B</option>
                          <option value="C">Option C</option>
                          <option value="D">Option D</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Category / Tag</label>
                        <input
                          type="text"
                          value={qCategory}
                          onChange={(e) => setQCategory(e.target.value)}
                          className="w-full p-1.5 rounded-lg bg-white border border-slate-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Explanation / Solution</label>
                      <textarea
                        rows={2}
                        value={qExp}
                        onChange={(e) => setQExp(e.target.value)}
                        placeholder="Detailed background context..."
                        className="w-full p-2 rounded-xl bg-white border border-slate-200 text-[11px]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleAddSingleQuestion}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl flex items-center justify-center space-x-1.5 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Question to List</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Active Question Queue */}
              <div className="lg:col-span-6 space-y-3 flex flex-col justify-between text-xs">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-black text-slate-900">
                      Quiz Question Queue ({quizQuestions.length})
                    </span>
                    {quizQuestions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setQuizQuestions([])}
                        className="text-rose-600 font-semibold hover:underline text-[11px]"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  {quizQuestions.length > 0 ? (
                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {quizQuestions.map((q, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-slate-900 leading-snug">
                              Q{idx + 1}. {q.question_text}
                            </span>
                            <button
                              type="button"
                              onClick={() => setQuizQuestions((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-slate-400 hover:text-rose-600 p-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 font-medium">
                            <div className={q.correct_option === 'A' ? 'font-bold text-emerald-700' : ''}>A) {q.option_a}</div>
                            <div className={q.correct_option === 'B' ? 'font-bold text-emerald-700' : ''}>B) {q.option_b}</div>
                            <div className={q.correct_option === 'C' ? 'font-bold text-emerald-700' : ''}>C) {q.option_c}</div>
                            <div className={q.correct_option === 'D' ? 'font-bold text-emerald-700' : ''}>D) {q.option_d}</div>
                          </div>

                          <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                            <span className="text-emerald-600 font-bold">Correct: Option {q.correct_option}</span>
                            <span className="truncate max-w-[150px]">{q.category}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 space-y-1">
                      <HelpCircle className="w-8 h-8 text-slate-300 mx-auto" />
                      <div className="font-bold text-slate-600">No questions in this quiz yet</div>
                      <div className="text-[11px]">Add questions on the left or use Bulk Paste.</div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsQuizModalOpen(false)}
                    className="px-4 py-2 text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving || quizQuestions.length === 0}
                    onClick={handleSaveQuizToDatabase}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl shadow-md shadow-emerald-500/20 flex items-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{saving ? 'Saving Quiz...' : `Save & Publish ${quizQuestions.length} Questions`}</span>
                  </button>
                </div>

              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ARTICLE MODAL */}
      {/* ========================================================================= */}
      {isArticleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingArticle ? 'Edit Article' : 'Add Current Affairs Article'}
              </h3>
              <button onClick={() => setIsArticleModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            {articleModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{articleModalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveArticle} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Headline *</label>
                <input
                  type="text"
                  required
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  placeholder="e.g. RBI Unveils Unified Lending Interface (ULI)"
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category *</label>
                  <select
                    value={artCategory}
                    onChange={(e) => setArtCategory(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                  >
                    <option value="Economy & Banking">Economy & Banking</option>
                    <option value="Defence & Science">Defence & Science</option>
                    <option value="National">National</option>
                    <option value="International">International</option>
                    <option value="Sports & Awards">Sports & Awards</option>
                    <option value="Government Schemes">Government Schemes</option>
                    <option value="Environment">Environment</option>
                    <option value="Appointments">Appointments</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Publication Date</label>
                  <input
                    type="date"
                    value={artDate}
                    onChange={(e) => setArtDate(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Summary (2-3 Lines) *</label>
                <textarea
                  rows={2}
                  required
                  value={artSummary}
                  onChange={(e) => setArtSummary(e.target.value)}
                  placeholder="Concise exam takeaway..."
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Article Breakdown *</label>
                <textarea
                  rows={4}
                  required
                  value={artContent}
                  onChange={(e) => setArtContent(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Why Important (Exam Context)</label>
                <input
                  type="text"
                  value={artImportance}
                  onChange={(e) => setArtImportance(e.target.value)}
                  placeholder="e.g. Important for Monetary Policy & Priority Sector Lending"
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-medium"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setIsArticleModalOpen(false)} className="px-4 py-2 text-slate-600 font-bold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-md shadow-purple-500/20"
                >
                  {saving ? 'Saving...' : 'Publish Article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
