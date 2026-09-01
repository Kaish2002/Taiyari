import { createClient } from '@/lib/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const redirectParam = requestUrl.searchParams.get('redirect') || requestUrl.searchParams.get('next');
  
  // Resolve base origin: check forwarded headers, configured site URL, or requestUrl.origin
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  const host = forwardedHost || request.headers.get('host');
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  
  const origin = host 
    ? `${forwardedProto}://${host}` 
    : (configuredSiteUrl || requestUrl.origin);

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        let destination = '/dashboard';
        
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, onboarding_completed')
            .eq('id', user.id)
            .maybeSingle();

          if (profile?.onboarding_completed === false) {
            destination = '/onboarding';
          } else if (profile?.role === 'admin') {
            destination = '/admin';
          } else if (
            redirectParam &&
            redirectParam.startsWith('/') &&
            !redirectParam.startsWith('//') &&
            !redirectParam.includes('\\') &&
            !redirectParam.startsWith('/onboarding')
          ) {
            destination = redirectParam;
          }
        }

        return NextResponse.redirect(new URL(destination, origin));
      } else {
        console.error('OAuth token exchange error:', error);
      }
    } catch (err) {
      console.error('Auth callback exception:', err);
    }
  }

  const loginUrl = new URL('/auth/login', origin);
  loginUrl.searchParams.set('error', 'oauth_failed');
  return NextResponse.redirect(loginUrl);
}
