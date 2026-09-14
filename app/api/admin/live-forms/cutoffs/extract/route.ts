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
          entries: [],
          error: 'UNAUTHORIZED',
          details: 'Admin authorization required to perform AI vision extraction.',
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
          entries: [],
          error: 'UPLOAD_FAILED',
          details: 'Neither imageUrl nor imageBase64 payload was received by the server.',
          message: 'Please provide either an imageUrl or imageBase64 data.',
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2a. Guard against accidental browser blob URLs
    if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('blob:')) {
      return NextResponse.json(
        {
          success: false,
          entries: [],
          error: 'INVALID_IMAGE',
          details: 'Received a local browser blob URL instead of actual image bytes. Send base64 image data.',
          message: 'Browser blob URLs cannot be fetched by server. Please send image data.',
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2b. MIME Type Validation
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (mimeType) {
      const cleanMime = String(mimeType).toLowerCase().trim();
      if (!allowedMimes.includes(cleanMime)) {
        return NextResponse.json(
          {
            success: false,
            entries: [],
            error: 'INVALID_IMAGE',
            details: `Unsupported image MIME type "${mimeType}". Allowed formats: JPG, JPEG, PNG, WEBP.`,
            message: `Unsupported image format "${mimeType}". Allowed formats: JPG, JPEG, PNG, WEBP.`,
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2c. Base64 payload size bounding and decode verification
    let decodedBuffer: Buffer | null = null;
    if (imageBase64 && typeof imageBase64 === 'string') {
      const MAX_BASE64_CHARS = 22 * 1024 * 1024; // ~15MB binary
      if (imageBase64.length > MAX_BASE64_CHARS) {
        return NextResponse.json(
          {
            success: false,
            entries: [],
            error: 'INVALID_IMAGE',
            details: 'Base64 image payload exceeds maximum allowed size limit of 15 MB.',
            message: 'Image payload exceeds maximum allowed size of 15 MB.',
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Decode and verify magic bytes
      try {
        const rawB64 = imageBase64.includes(';base64,') ? imageBase64.split(';base64,')[1] : imageBase64;
        decodedBuffer = Buffer.from(rawB64, 'base64');
        if (!decodedBuffer || decodedBuffer.length === 0) {
          return NextResponse.json(
            {
              success: false,
              entries: [],
              error: 'INVALID_IMAGE',
              details: 'Image base64 data decoded to 0 bytes.',
              message: 'Uploaded image file appears empty or corrupted.',
            },
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const isPng = decodedBuffer.length >= 8 && decodedBuffer[0] === 0x89 && decodedBuffer[1] === 0x50 && decodedBuffer[2] === 0x4e && decodedBuffer[3] === 0x47;
        const isJpg = decodedBuffer.length >= 3 && decodedBuffer[0] === 0xff && decodedBuffer[1] === 0xd8 && decodedBuffer[2] === 0xff;
        const isWebp = decodedBuffer.length >= 12 && decodedBuffer.toString('ascii', 0, 4) === 'RIFF' && decodedBuffer.toString('ascii', 8, 12) === 'WEBP';

        if (!isPng && !isJpg && !isWebp) {
          return NextResponse.json(
            {
              success: false,
              entries: [],
              error: 'INVALID_IMAGE',
              details: 'Decoded binary bytes do not match valid PNG, JPEG, or WEBP image header signatures.',
              message: 'Invalid image format: file contents do not match PNG, JPG, or WEBP format.',
            },
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
      } catch (decodeErr: any) {
        return NextResponse.json(
          {
            success: false,
            entries: [],
            error: 'INVALID_IMAGE',
            details: `Failed to decode base64 image data: ${decodeErr.message}`,
            message: 'Corrupted image data could not be decoded.',
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2d. SSRF Protection for external imageUrl
    if (imageUrl && typeof imageUrl === 'string') {
      try {
        const parsedUrl = new URL(imageUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          return NextResponse.json(
            {
              success: false,
              entries: [],
              error: 'INVALID_IMAGE',
              details: 'Image URL must use http or https protocol.',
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
              entries: [],
              error: 'INVALID_IMAGE',
              details: 'Fetching internal or loopback addresses is forbidden (SSRF protection).',
              message: 'Fetching internal addresses is forbidden.',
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
                entries: [],
                error: 'INVALID_IMAGE',
                details: 'Fetching private IP addresses is forbidden (SSRF protection).',
                message: 'Fetching private IP addresses is forbidden.',
              },
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
          }
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            entries: [],
            error: 'INVALID_IMAGE',
            details: 'Provided image URL is invalid or malformed.',
            message: 'Provided image URL is invalid or malformed.',
          },
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Development logging
    if (process.env.NODE_ENV === 'development') {
      console.log('[CUTOFF_EXTRACTION_ROUTE]', {
        mimeType: mimeType || 'image/png',
        byteSize: decodedBuffer ? decodedBuffer.length : 'url',
        hasContext: Boolean(context),
      });
    }

    // 3. Perform AI vision extraction
    const extractionResult = await extractCutoffsFromImage({
      imageUrl,
      imageBase64,
      mimeType,
      context,
    });

    if (!extractionResult.success) {
      const statusCode =
        extractionResult.error === 'AI_PROVIDER_NOT_CONFIGURED' ? 422 :
        extractionResult.error === 'EMPTY_EXTRACTION' ? 422 :
        extractionResult.error === 'INVALID_AI_JSON' ? 422 :
        extractionResult.error === 'SCHEMA_VALIDATION_FAILED' ? 422 :
        400;

      return NextResponse.json(
        {
          success: false,
          entries: [],
          records: [],
          error: extractionResult.error || 'AI_EXTRACTION_FAILED',
          details: extractionResult.details || extractionResult.message || 'Vision provider could not extract cutoff table.',
          message: extractionResult.message || 'Cutoff data could not be extracted from this image.',
          warnings: extractionResult.warnings || [],
        },
        {
          status: statusCode,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // 4. Transform flat records into review matrix rows for admin review UI
    const reviewRows = convertAiRecordsToReviewRows(
      extractionResult.records,
      extractionResult.detected_year || context?.year
    );

    return NextResponse.json(
      {
        success: true,
        entries: extractionResult.entries,
        records: extractionResult.records,
        warnings: extractionResult.warnings || [],
        reviewRows,
        confidence_summary: extractionResult.confidence_summary,
        detected_year: extractionResult.detected_year,
        detected_stage: extractionResult.detected_stage,
        raw_title: extractionResult.raw_title,
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('[CUTOFF_EXTRACTION_ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        entries: [],
        records: [],
        error: 'INTERNAL_SERVER_ERROR',
        details: error.message || 'An unexpected error occurred during cutoff extraction.',
        message: error.message || 'An unexpected error occurred during cutoff extraction.',
        warnings: [error.message],
      },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

