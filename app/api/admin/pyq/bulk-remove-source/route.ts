import { NextRequest } from 'next/server';
import { POST as handleRemoveSource } from '../remove-source/route';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return handleRemoveSource(req);
}
