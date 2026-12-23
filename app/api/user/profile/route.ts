import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { createClient as createServerSupabase } from '@/lib/supabase/server';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';

export const dynamic = 'force-dynamic';

const PREPARATION_LEVELS = ['beginner', 'intermediate', 'advanced'];
const LANGUAGES = ['en', 'hi'];

async function getDbClient() {
  if (isServiceRoleConfigured()) {
    return getPyqServerSupabase();
  }
  return await createServerSupabase();
}

/**
 * GET /api/user/profile
 * Authoritatively retrieves or initializes the profile and admin RBAC for the authenticated user.
 */
export async function GET() {
  try {
    const authResult = await resolveServerAdminAuth();

    if (!authResult.authenticated || !authResult.profile) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized', authenticated: false },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      profile: authResult.profile,
      adminUser: authResult.adminUser,
      isAdmin: authResult.isAdmin,
      isSuperAdmin: authResult.isSuperAdmin,
      isModerator: authResult.isModerator,
      permissions: authResult.permissions,
    });
  } catch (err: any) {
    console.error('[Profile API] GET unhandled exception:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/user/profile
 * Safely updates profile fields and target exams for the authenticated Clerk user.
 */
export async function PATCH(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = await getDbClient();

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, clerk_user_id')
      .eq('clerk_user_id', userId)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ success: false, error: 'Profile not found' }, { status: 404 });
    }

    const body = await req.json();
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.name === 'string' && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (body.date_of_birth !== undefined) {
      updateData.date_of_birth = body.date_of_birth || null;
    }
    if (body.gender !== undefined) {
      updateData.gender = body.gender || null;
    }
    if (body.onboarding_completed !== undefined) {
      updateData.onboarding_completed = Boolean(body.onboarding_completed);
    }
    if (PREPARATION_LEVELS.includes(body.preparation_level)) {
      updateData.preparation_level = body.preparation_level;
    }
    if (LANGUAGES.includes(body.preferred_language)) {
      updateData.preferred_language = body.preferred_language;
    }

    // Exams may arrive as an id, a slug or a name. Known ones are stored as ids; anything else
    // is an exam the student typed in and is kept as text.
    const examIds: string[] = [];
    if (Array.isArray(body.target_exams)) {
      const { data: activeExams } = await supabase.from('exams').select('id, slug, name').eq('active', true);
      const targets = body.target_exams.map((target: unknown) => String(target).trim().slice(0, 80)).filter(Boolean);
      updateData.target_exams = targets.map((text: string) => {
        const found = activeExams?.find((e) => e.id === text || e.slug === text || e.name.toLowerCase() === text.toLowerCase());
        if (found) examIds.push(found.id);
        return found ? found.id : text;
      });
    }

    const { data: updated, error: updateErr } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', profile.id)
      .select('*')
      .maybeSingle();

    if (updateErr) {
      console.error('[Profile API] Error updating profile:', updateErr);
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    // If target_exams were updated, synchronize user_exam_preferences table
    if (Array.isArray(body.target_exams)) {
      await supabase.from('user_exam_preferences').delete().eq('user_id', profile.id);
      if (examIds.length > 0) {
        const prefRows = examIds.map((examId) => ({
          user_id: profile.id,
          exam_id: examId,
        }));
        await supabase.from('user_exam_preferences').insert(prefRows);
      }
    }

    return NextResponse.json({ success: true, profile: updated });
  } catch (err: any) {
    console.error('[Profile API] PATCH unhandled exception:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 });
  }
}
