import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh auth session
  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  // Fetch user profile if logged in
  let profile: any = null;
  if (user) {
    const { data: pData } = await supabase
      .from('profiles')
      .select('role, onboarding_completed')
      .eq('id', user.id)
      .maybeSingle();
    profile = pData;
  }

  const isOnboarded = profile?.onboarding_completed === true;

  // 1. Guard /onboarding route
  if (path === '/onboarding') {
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', '/onboarding');
      return NextResponse.redirect(loginUrl);
    }
    if (isOnboarded) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return response;
  }

  // 2. Guard auth routes for logged in users
  if (path === '/auth/login' || path === '/auth/signup') {
    if (user) {
      if (!isOnboarded) {
        return NextResponse.redirect(new URL('/onboarding', request.url));
      }
      const redirect = request.nextUrl.searchParams.get('redirect');
      if (redirect && redirect.startsWith('/') && !redirect.startsWith('/onboarding')) {
        return NextResponse.redirect(new URL(redirect, request.url));
      }

      const isAdmin = profile?.role === 'admin';
      return NextResponse.redirect(new URL(isAdmin ? '/admin' : '/dashboard', request.url));
    }
  }

  // 3. Guard /admin routes
  if (path.startsWith('/admin')) {
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return NextResponse.redirect(loginUrl);
    }

    const isAdmin = profile?.role === 'admin';
    if (!isAdmin) {
      const dashUrl = new URL(isOnboarded ? '/dashboard' : '/onboarding', request.url);
      dashUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(dashUrl);
    }
  }

  // 4. Guard protected student routes requiring completed onboarding
  const requiresOnboarding = 
    path.startsWith('/dashboard') ||
    path.startsWith('/bookmarks') ||
    path.startsWith('/pyqs/practice') ||
    path.includes('/attempt');

  if (requiresOnboarding) {
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return NextResponse.redirect(loginUrl);
    }

    if (!isOnboarded) {
      const onboardingUrl = new URL('/onboarding', request.url);
      return NextResponse.redirect(onboardingUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
