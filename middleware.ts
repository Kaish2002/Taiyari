import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fgeynvegdligvuqwprks.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnZXludmVnZGxpZ3Z1cXdwcmtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5MzgwNTUsImV4cCI6MjEwMzUxNDA1NX0.gxlPYtexPMTWyxo5z-ByRd_7xsHxmuKvtMl2gqVQScE';

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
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

  // 1. If already authenticated and visiting /auth/login or /auth/signup, forward them
  if (path === '/auth/login' || path === '/auth/signup') {
    if (user) {
      const redirect = request.nextUrl.searchParams.get('redirect');
      if (redirect && redirect.startsWith('/')) {
        return NextResponse.redirect(new URL(redirect, request.url));
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      const isAdmin = profile?.role === 'admin' || user.email?.includes('admin');
      return NextResponse.redirect(new URL(isAdmin ? '/admin' : '/dashboard', request.url));
    }
  }

  // 2. Guard /admin routes
  if (path.startsWith('/admin')) {
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return NextResponse.redirect(loginUrl);
    }

    // Check admin role in public.profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const isAdmin = profile?.role === 'admin' || user.email?.includes('admin');
    if (!isAdmin) {
      const dashUrl = new URL('/dashboard', request.url);
      dashUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(dashUrl);
    }
  }

  // 3. Guard /dashboard or /bookmarks for unauthenticated users
  if (path.startsWith('/dashboard') || path.startsWith('/bookmarks')) {
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, icons)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
