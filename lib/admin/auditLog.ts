import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-side audit logger for admin API routes (service-role client).
 * Writes the real admin_activity_logs columns and never throws: audit failures are
 * reported to the server log instead of breaking the admin action.
 */
export async function logServerAdminActivity(
  db: SupabaseClient,
  entry: {
    actorId?: string | null;
    actorEmail?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: Record<string, any>;
  }
): Promise<void> {
  try {
    const { error } = await db.from('admin_activity_logs').insert({
      actor_id: entry.actorId ?? null,
      actor_email: entry.actorEmail || 'admin',
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      metadata: entry.metadata ?? {},
    });
    if (error) {
      console.error('[audit] Failed to write admin_activity_logs:', error.message);
    }
  } catch (err: any) {
    console.error('[audit] Failed to write admin_activity_logs:', err?.message || err);
  }
}
