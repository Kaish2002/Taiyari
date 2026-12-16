import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/primarySuperAdmin';
import { isSafeInternalRedirect } from '@/lib/security/redirectValidation';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const redirectParam = requestUrl.searchParams.get('redirect') || requestUrl.searchParams.get('next');
  
  // Resolve destination origin:
  const requestHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || requestUrl.host;
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const isLocal = requestHost.includes('localhost') || requestHost.includes('127.0.0.1');
  const protocol = forwardedProto || (isLocal ? 'http' : 'https');
  const origin = `${protocol}://${requestHost}`;

  if (code) {
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

      // Capture all cookies generated or deleted during OAuth exchange
      const responseCookies: { name: string; value: string; options?: CookieOptions }[] = [];

      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            cookiesToSet.forEach(({ name, value, options }) => {
              responseCookies.push({ name, value, options });
            });
          },
        },
      });

      const { data, error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        let destination = '/dashboard';
        
        const user = data.user || (await supabase.auth.getUser()).data.user;
        if (user) {
          const [profileRes, adminRes] = await Promise.all([
            supabase
              .from('profiles')
              .select('id, role, onboarding_completed')
              .eq('id', user.id)
              .maybeSingle(),
            supabase
              .from('admin_users')
              .select('status, role_id')
              .eq('user_id', user.id)
              .maybeSingle(),
          ]);
          let profile = profileRes.data;
          const adminRecord = adminRes.data;

          // If profile hasn't been created yet by the database trigger, safely create it
          if (!profile) {
            const meta = user.user_metadata || {};
            const name = meta.name || meta.full_name || user.email?.split('@')[0] || 'Aspirant';
            const avatar = meta.avatar_url || meta.picture || null;
            
            const { data: newProfile } = await supabase
              .from('profiles')
              .upsert({
                id: user.id,
                email: user.email,
                name,
                avatar_url: avatar,
                role: 'user',
                onboarding_completed: false,
              })
              .select('id, role, onboarding_completed')
              .maybeSingle();
              
            profile = newProfile;
          }

          const isSuperAdminEmail = user.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
          const isAuthorizedAdmin = isSuperAdminEmail || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));
          const isOnboarded = profile?.onboarding_completed === true;

          if (!isOnboarded) {
            destination = '/onboarding';
          } else if (isAuthorizedAdmin) {
            destination = '/admin';
          } else if (
            redirectParam &&
            isSafeInternalRedirect(redirectParam) &&
            !redirectParam.startsWith('/onboarding')
          ) {
            destination = redirectParam;
          }
        }

        const redirectUrl = new URL(destination, origin);
        const response = NextResponse.redirect(redirectUrl);

        // Attach all session cookies to the redirect response with full options (maxAge, path, sameSite)
        responseCookies.forEach(({ name, value, options }) => {
          response.cookies.set({
            name,
            value,
            ...options,
          });
        });

        return response;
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
