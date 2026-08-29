import { createClient } from '@/lib/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const redirectParam = requestUrl.searchParams.get('redirect') || requestUrl.searchParams.get('next');
  const origin = requestUrl.origin;

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        // Safe internal destination redirect
        let destination = '/dashboard';
        if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
          destination = redirectParam;
        } else {
          // Check role to route admins to /admin and students to /dashboard
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', user.id)
              .maybeSingle();

            if (profile?.role === 'admin') {
              destination = '/admin';
            }
          }
        }

        // Forward to destination
        return NextResponse.redirect(new URL(destination, origin));
      } else {
        console.error('OAuth token exchange error:', error);
      }
    } catch (err) {
      console.error('Auth callback exception:', err);
    }
  }

  // If code exchange failed or no code present, redirect back to login with friendly error
  const loginUrl = new URL('/auth/login', origin);
  loginUrl.searchParams.set('error', 'oauth_failed');
  return NextResponse.redirect(loginUrl);
}
