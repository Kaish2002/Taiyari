import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';

const COOKIE = 'tb_guest';
const MAX_AGE = 60 * 60 * 24 * 90;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export const guestTokenHash = (req: NextRequest): string | null => {
  const token = req.cookies.get(COOKIE)?.value;
  return token ? hash(token) : null;
};

export async function createGuest(name: string, email: string | null): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const { error } = await getPyqServerSupabase().rpc('guest_create', {
    p_token_hash: hash(token),
    p_name: name,
    p_email: email,
  });
  if (error) throw error;
  return token;
}

export function setGuestCookie(res: NextResponse, token: string | null) {
  res.cookies.set(COOKIE, token || '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: token ? MAX_AGE : 0,
  });
}
