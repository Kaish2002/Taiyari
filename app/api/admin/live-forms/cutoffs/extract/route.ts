import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { extractCutoffsFromImage } from '@/lib/cutoffs/cutoffAiExtractor';
import { convertAiRecordsToReviewRows } from '@/lib/cutoffs/cutoffImportPipeline';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate admin user
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        {
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Admin authorization required to perform AI extraction.',
        },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Parse request payload
    const body = await req.json().catch(() => ({}));
    const { imageUrl, imageBase64, mimeType, context } = body || {};

    if (!imageUrl && !imageBase64) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_REQUEST',
          message: 'Please provide either an imageUrl or imageBase64 data.',
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2a. MIME Type Validation
    if (mimeType) {
      const cleanMime = String(mimeType).toLowerCase().trim();
      const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedMimes.includes(cleanMime)) {
        return NextResponse.json(
          {
            success: false,
            error: 'UNSUPPORTED_MIME_TYPE',
            message: `Unsupported image format "${mimeType}". Allowed formats: JPG, JPEG, PNG, WEBP.`,
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2b. Base64 payload size bounding (15MB image ~ 22MB base64 string)
    if (imageBase64 && typeof imageBase64 === 'string') {
      const MAX_BASE64_CHARS = 22 * 1024 * 1024; // ~15MB
      if (imageBase64.length > MAX_BASE64_CHARS) {
        return NextResponse.json(
          {
            success: false,
            error: 'PAYLOAD_TOO_LARGE',
            message: 'Image payload exceeds maximum allowed size of 15 MB.',
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2c. SSRF Protection for external imageUrl
    if (imageUrl && typeof imageUrl === 'string') {
      try {
        const parsedUrl = new URL(imageUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          return NextResponse.json(
            {
              success: false,
              error: 'INVALID_URL_PROTOCOL',
              message: 'Image URL must use http or https protocol.',
            },
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const hostname = parsedUrl.hostname.toLowerCase();
        const forbiddenHostnames = [
          'localhost',
          '127.0.0.1',
          '0.0.0.0',
          '169.254.169.254',
          'metadata.google.internal',
        ];

        if (forbiddenHostnames.includes(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
          return NextResponse.json(
            {
              success: false,
              error: 'FORBIDDEN_URL_TARGET',
              message: 'Fetching internal or loopback addresses is forbidden (SSRF protection).',
            },
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        // Check private IPv4 ranges
        const ipMatch = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
        if (ipMatch) {
          const p1 = parseInt(ipMatch[1], 10);
          const p2 = parseInt(ipMatch[2], 10);
          if (
            p1 === 127 ||
            p1 === 10 ||
            p1 === 0 ||
            (p1 === 172 && p2 >= 16 && p2 <= 31) ||
            (p1 === 192 && p2 === 168) ||
            (p1 === 169 && p2 === 254)
          ) {
            return NextResponse.json(
              {
                success: false,
                error: 'FORBIDDEN_PRIVATE_IP',
                message: 'Fetching private IP addresses is forbidden (SSRF protection).',
              },
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
          }
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: 'MALFORMED_URL',
            message: 'Provided image URL is invalid or malformed.',
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 3. Perform AI vision extraction
    const extractionResult = await extractCutoffsFromImage({
      imageUrl,
      imageBase64,
      mimeType,
      context,
    });

    if (!extractionResult.success) {
      const statusCode = extractionResult.error === 'AI_PROVIDER_NOT_CONFIGURED' ? 422 : 400;
      return NextResponse.json(extractionResult, {
        status: statusCode,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 4. Transform flat records into review matrix rows for admin review UI
    const reviewRows = convertAiRecordsToReviewRows(
      extractionResult.records,
      extractionResult.detected_year || context?.year
    );

    return NextResponse.json(
      {
        ...extractionResult,
        reviewRows,
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('[CUTOFF_EXTRACTION_ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'An unexpected error occurred during cutoff extraction.',
      },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
