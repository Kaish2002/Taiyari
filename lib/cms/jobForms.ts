import { supabase } from '@/lib/supabase/client';
import { getIndianTodayDateString } from '@/lib/utils/deadlineHelper';
import { JOB_NOTIFICATION_COLUMNS, type JobNotificationForm } from '@/lib/utils/jobNotifications';

/** Published forms whose last date has not passed, for the notification strip. */
export async function fetchJobNotificationForms(): Promise<JobNotificationForm[]> {
  const { data, error } = await supabase
    .from('live_forms')
    .select(JOB_NOTIFICATION_COLUMNS)
    .not('status', 'in', '("draft","archived")')
    .gte('application_last_date', getIndianTodayDateString())
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as JobNotificationForm[];
}
