import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fgeynvegdligvuqwprks.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnZXludmVnZGxpZ3Z1cXdwcmtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5MzgwNTUsImV4cCI6MjEwMzUxNDA1NX0.gxlPYtexPMTWyxo5z-ByRd_7xsHxmuKvtMl2gqVQScE';

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

