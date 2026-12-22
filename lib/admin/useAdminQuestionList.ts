import { useCallback, useEffect, useState } from 'react';
import { Question } from '@/lib/types';

export interface AdminQuestionFilters {
  examId?: string;
  sectionId?: string;
  topicId?: string;
  difficulty?: string;
  source?: string;
  search?: string;
  /** One of QUESTION_CHECKS. */
  check?: string;
  status?: string;
  paperId?: string;
}

/**
 * One page of the question bank, filtered, searched and counted by the server so that
 * every question can be reached. Nothing is loaded until `enabled`.
 */
export function useAdminQuestionList(filters: AdminQuestionFilters, pageSize: number, enabled: boolean) {
  const [search, setSearch] = useState(filters.search || '');
  const typedSearch = filters.search || '';
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typedSearch), 300);
    return () => clearTimeout(timer);
  }, [typedSearch]);

  const filterKey = enabled
    ? new URLSearchParams(
        Object.entries({ ...filters, search: search.trim(), pageSize: String(pageSize) }).filter(
          (entry): entry is [string, string] => Boolean(entry[1]) && entry[1] !== 'all'
        )
      ).toString()
    : null;

  // The page belongs to one set of filters: changing them starts again at page 1.
  const [position, setPosition] = useState({ filterKey, page: 1 });
  const page = position.filterKey === filterKey ? position.page : 1;
  const setPage = useCallback((next: number) => setPosition({ filterKey, page: Math.max(1, next) }), [filterKey]);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (filterKey === null) {
      setQuestions([]);
      setTotalCount(0);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/admin/questions?${filterKey}&page=${page}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to load questions');
        if (cancelled) return;
        // The last page can empty out after a delete.
        if (page > 1 && data.questions.length === 0) setPage(page - 1);
        setQuestions(data.questions);
        setTotalCount(data.totalCount);
      })
      .catch((err) => {
        if (cancelled) return;
        setQuestions([]);
        setTotalCount(0);
        setError(err.message || 'Failed to load questions');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filterKey, page, version, setPage]);

  return {
    questions,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    page,
    setPage,
    loading,
    error,
    reload,
  };
}
