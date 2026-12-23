'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/context/AuthContext';
import { supabase } from '@/lib/supabase/client';
import type { LiveForm } from '@/lib/types';

const NONE = new Set<string>();

function withForm(ids: Set<string>, formId: string, isSaved: boolean): Set<string> {
  const next = new Set(ids);
  if (isSaved) next.add(formId);
  else next.delete(formId);
  return next;
}

/** Stores or removes a saved form. False when the database did not do it. */
async function storeSavedForm(userId: string, form: LiveForm, isSaved: boolean): Promise<boolean> {
  const { error } = isSaved
    ? await supabase.from('bookmarks').insert({
        user_id: userId,
        content_type: 'live_form',
        content_id: form.id,
        metadata: {
          slug: form.slug,
          title: form.title,
          organization: form.organization,
          category: form.category,
          last_date: form.application_last_date,
          vacancies: form.vacancies,
        },
      })
    : await supabase.from('bookmarks').delete().eq('user_id', userId).eq('content_type', 'live_form').eq('content_id', form.id);
  return !error;
}

/**
 * The forms this student has saved, for the list and for the page of a form.
 * They belong to an account, so visitors are asked to sign in. `onStored` runs after each change.
 */
export function useSavedForms(onStored?: () => void): { savedIds: Set<string>; toggleSaved: (form: LiveForm) => void } {
  const { user, profile, loading, openAuthModal } = useAuth();
  const userId = profile?.id;
  /** Null until we know what the student saved before. */
  const [savedIds, setSavedIds] = useState<Set<string> | null>(null);
  const [tap, setTap] = useState<{ form: LiveForm; isSaved: boolean } | null>(null);

  useEffect(() => {
    setSavedIds(null);
    if (!userId) return;
    let isCurrent = true;
    supabase
      .from('bookmarks')
      .select('content_id')
      .eq('user_id', userId)
      .eq('content_type', 'live_form')
      .then(({ data }) => {
        if (isCurrent) setSavedIds(new Set(data?.map((row) => row.content_id)));
      });
    return () => { isCurrent = false; };
  }, [userId]);

  // On a slow phone the button can be tapped before we know who is signed in. The tap waits for that.
  useEffect(() => {
    if (!tap || loading || (user && !savedIds)) return;
    setTap(null);
    if (!userId || !savedIds) {
      openAuthModal({ title: 'Sign in to save this form', subtitle: 'Saved forms stay in your account, so you can find them before the last date.' });
      return;
    }
    if (savedIds.has(tap.form.id) === tap.isSaved) return;
    const mark = (isSaved: boolean) => setSavedIds((ids) => ids && withForm(ids, tap.form.id, isSaved));
    mark(tap.isSaved);
    // The icon goes back when nothing was stored.
    storeSavedForm(userId, tap.form, tap.isSaved).then((isStored) => { if (isStored) onStored?.(); else mark(!tap.isSaved); });
  }, [tap, loading, user, userId, savedIds, openAuthModal, onStored]);

  return { savedIds: savedIds ?? NONE, toggleSaved: (form) => setTap({ form, isSaved: !savedIds?.has(form.id) }) };
}
