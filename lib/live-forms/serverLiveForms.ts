/**
 * Canonical Server-Side Data Fetcher for Live Government Forms
 * Single query source for public pages, API routes, and SSR hydration.
 * Configured with Next.js cache tag 'live-government-forms' for on-demand revalidation.
 */

import { createClient } from '@supabase/supabase-js';
import type { LiveForm } from '@/lib/types';
import { isFormPublished } from './liveFormsService';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export async function getLiveGovernmentForms(options?: {
  includeDrafts?: boolean;
}): Promise<LiveForm[]> {
  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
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
