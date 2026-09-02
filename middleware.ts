import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function createRedirect(url: URL | string, sourceResponse: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const path = request.nextUrl.pathname;
  const code = request.nextUrl.searchParams.get('code');

  // If Supabase ever redirects an OAuth callback to root ('/?code=...') or any non-callback route,
  // immediately forward it to /auth/callback so the authorization code can be exchanged for a session!
  if (code && !path.startsWith('/auth/callback')) {
    const hostname = request.nextUrl.hostname;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost');
    const isPreview =
      process.env.VERCEL_ENV === 'preview' ||
      (hostname.endsWith('.vercel.app') &&
        !hostname.includes('taiyari-kaish2002s-projects') &&
        !hostname.includes('taiyari-production'));

    const origin = (isLocal || isPreview) ? request.nextUrl.origin : 'https://taiyari.in';
    const callbackUrl = new URL('/auth/callback', origin);
    callbackUrl.search = request.nextUrl.search;
    return NextResponse.redirect(callbackUrl);
  }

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
      return createRedirect(loginUrl, response);
    }
    if (isOnboarded) {
      return createRedirect(new URL('/dashboard', request.url), response);
    }
    return response;
  }

  // 2. Guard auth routes for logged in users
  if (path === '/auth/login' || path === '/auth/signup') {
    if (user) {
      if (!isOnboarded) {
        return createRedirect(new URL('/onboarding', request.url), response);
      }
      const redirect = request.nextUrl.searchParams.get('redirect');
      if (redirect && redirect.startsWith('/') && !redirect.startsWith('/onboarding') && !redirect.startsWith('//')) {
        return createRedirect(new URL(redirect, request.url), response);
      }

      const isAdmin = profile?.role === 'admin';
      return createRedirect(new URL(isAdmin ? '/admin' : '/dashboard', request.url), response);
    }
  }

  // 3. Guard /admin routes
  if (path.startsWith('/admin')) {
    if (process.env.NODE_ENV === 'development') {
      return response;
    }

    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return createRedirect(loginUrl, response);
    }

    const isAdmin = profile?.role === 'admin';
    if (!isAdmin) {
      const dashUrl = new URL(isOnboarded ? '/dashboard' : '/onboarding', request.url);
      dashUrl.searchParams.set('error', 'unauthorized');
      return createRedirect(dashUrl, response);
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
      return createRedirect(loginUrl, response);
    }

    if (!isOnboarded) {
      const onboardingUrl = new URL('/onboarding', request.url);
      return createRedirect(onboardingUrl, response);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
