import { Exam, ExamSection, ExamTopic, ExamStage } from '@/lib/types';

export interface AdminTaxonomyContext {
  examId: string;
  sectionId: string;
  topicId?: string | null;
  exam?: Exam | null;
  section?: ExamSection | null;
  topic?: ExamTopic | null;
  stage?: ExamStage | null;
}

export interface LastUsedTaxonomyContext {
  examId: string;
  examName: string;
  sectionId: string;
  sectionName: string;
  topicId?: string | null;
  topicName?: string | null;
  timestamp: number;
}

const STORAGE_KEY = 'taiyari_admin_last_taxonomy_context';

export function getLastUsedTaxonomyContext(): LastUsedTaxonomyContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

export function saveLastUsedTaxonomyContext(data: {
  examId: string;
  examName: string;
  sectionId: string;
  sectionName: string;
  topicId?: string | null;
  topicName?: string | null;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: LastUsedTaxonomyContext = {
      ...data,
      timestamp: Date.now(),
    };
    const serialized = JSON.stringify(payload);
    localStorage.setItem(STORAGE_KEY, serialized);
    sessionStorage.setItem(STORAGE_KEY, serialized);
  } catch (e) {
    // Ignore storage errors
  }
}

export function clearLastUsedTaxonomyContext(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    // Ignore
  }
}
