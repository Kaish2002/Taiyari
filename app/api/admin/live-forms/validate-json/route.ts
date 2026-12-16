import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { validateLiveFormJson } from '@/lib/live-forms/liveFormSchema';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate admin user
    const { authorized } = await verifyAdminRequest({ permission: 'manage_recruitments', request: req });
    if (!authorized) {
      return NextResponse.json(
        {
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Admin authorization required to perform JSON validation.',
        },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Parse payload with size boundary
    const bodyText = await req.text().catch(() => '');
    if (!bodyText || !bodyText.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'EMPTY_PAYLOAD',
          message: 'Payload is empty. Please send valid JSON content.',
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Payload size cap: 10MB
    const MAX_BYTES = 10 * 1024 * 1024;
    if (Buffer.byteLength(bodyText, 'utf8') > MAX_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: 'PAYLOAD_TOO_LARGE',
          message: 'Uploaded JSON payload exceeds maximum allowed size of 10 MB.',
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    let parsedJson: any;
    try {
      parsedJson = JSON.parse(bodyText);
    } catch (parseErr: any) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_JSON_SYNTAX',
          message: `JSON Syntax Error: ${parseErr.message || 'Malformed JSON syntax.'}`,
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. Execute canonical validation engine
    const validationResult = validateLiveFormJson(parsedJson);

    return NextResponse.json(
      {
        success: true,
        validation: validationResult,
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('[LIVE_FORM_JSON_VALIDATION_ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'An unexpected error occurred during JSON validation.',
      },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
