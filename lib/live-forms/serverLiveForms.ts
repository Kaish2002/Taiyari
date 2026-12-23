/**
 * Canonical Server-Side Data Fetcher for Live Government Forms
 * Single query source for public pages, API routes, and SSR hydration.
 * Configured with Next.js cache tag 'live-government-forms' for on-demand revalidation.
 */

import { createClient } from '@supabase/supabase-js';
import type { LiveForm } from '@/lib/types';
import { isFormPublished } from './liveFormsService';
import { PRIORITY_SETTING_KEY, parsePriorityIds } from './priorityForms';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

/** Every read shares one cache tag, so the admin panel can refresh the pages at once. */
function createCachedClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      fetch: (url, fetchOptions = {}) => {
        return fetch(url, {
          ...fetchOptions,
          next: {
            tags: ['live-government-forms'],
            revalidate: 60,
          },
        });
      },
    },
    auth: {
      persistSession: false,
    },
  });
}

export async function getLiveGovernmentForms(options?: {
  includeDrafts?: boolean;
}): Promise<LiveForm[]> {
  try {
    const supabase = createCachedClient();

    let query = supabase.from('live_forms').select('*');

    if (!options?.includeDrafts) {
      // Exclude drafts and archived forms.
      // This includes 'published', legacy 'LIVE', 'active', etc.
      query = query
        .not('status', 'in', '("draft","archived")')
        .not('publication_status', 'eq', 'draft');
    }

    const { data, error } = await query.order('application_last_date', { ascending: true });

    if (error) {
      console.error('[getLiveGovernmentForms] Supabase query error:', error);
      return [];
    }

    const records = data || [];
    if (options?.includeDrafts) {
      return records;
    }

    return records.filter((f) => isFormPublished(f));
  } catch (err) {
    console.error('[getLiveGovernmentForms] Execution error:', err);
    return [];
  }
}

/** Ids of the forms that the admin keeps at the top of the Live Forms page, in order. */
export async function getPriorityFormIds(): Promise<string[]> {
  try {
    const { data, error } = await createCachedClient()
      .from('website_settings')
      .select('value')
      .eq('key', PRIORITY_SETTING_KEY)
      .maybeSingle();
    if (error) console.error('[getPriorityFormIds] Supabase query error:', error);
    return parsePriorityIds(data?.value);
  } catch (err) {
    console.error('[getPriorityFormIds] Execution error:', err);
    return [];
  }
}
