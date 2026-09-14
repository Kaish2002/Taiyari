/**
 * Server-side AI Vision Extraction Service for Cutoff Tables
 * 
 * Supports:
 * - Google Gemini (gemini-3.6-flash) via native REST API [Primary]
 * - OpenAI (gpt-4o-mini / gpt-4o) via native REST API [Alternative]
 * 
 * Zero external heavy dependencies - uses native fetch.
 * Strict anti-hallucination: Never invents numbers; flags uncertain/ambiguous values.
 */

import {
  type ExtractedCutoffItem,
  type ExtractedCutoffEntry,
  normalizeCategoryKey,
  parseAiJsonResponse,
  validateImageBufferMagicBytes,
  type CutoffExtractionResponse,
} from './cutoffImportPipeline.ts';

export { parseAiJsonResponse, type CutoffExtractionResponse, type ExtractedCutoffEntry };

export interface CutoffExtractionContext {
  org?: string;
  title?: string;
  stage?: string;
  year?: number;
}

const CUTOFF_EXTRACTION_SYSTEM_PROMPT = `
You are extracting structured data from an official examination cutoff table.

Read ONLY values visibly present in the supplied image.

Identify table headers and map every row to:
year
zone
discipline
category
cutoffValue

Return ONLY valid structured JSON.

Rules:
- Never infer or fabricate a cutoff value.
- Preserve category names such as UR, OBC, EWS, SC, ST exactly where possible.
- Convert numeric cutoff values to numbers.
- Ignore page numbers, footnotes, advertisements, headers and unrelated text.
- If the same table contains multiple zones/forces/disciplines, preserve each row separately.
- Do not merge rows.
- Do not drop rows merely because they have similar values.
- If a value is unreadable, mark the row as uncertain rather than guessing.
- Validate that every returned cutoffValue is numeric.

EXPECTED RESPONSE FORMAT:
{
  "raw_title": "string or null",
  "detected_year": 2024,
  "detected_stage": "string or null",
  "entries": [
    {
      "year": 2024,
      "zone": "Delhi Police",
      "discipline": "Sub-Inspector (Executive)",
      "category": "UR",
      "cutoffValue": 76.34
    }
  ],
  "warnings": []
}
`;

/**
 * Extracts cutoff records from an image buffer or URL using available AI providers.
 */
export async function extractCutoffsFromImage(params: {
  imageUrl?: string;
  imageBase64?: string;
  mimeType?: string;
  context?: CutoffExtractionContext;
}): Promise<CutoffExtractionResponse> {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiApiKey = process.env.OPENAI_API_KEY?.trim();

  // 1. Prepare base64 and mime type
  let base64Data = params.imageBase64 || '';
  let mime = params.mimeType || 'image/png';

  if (!base64Data && params.imageUrl) {
    try {
      const imgRes = await fetch(params.imageUrl);
      if (!imgRes.ok) {
        throw new Error(`Failed to fetch image from URL: ${imgRes.statusText}`);
      }
      const arrayBuffer = await imgRes.arrayBuffer();
      base64Data = Buffer.from(arrayBuffer).toString('base64');
      const contentType = imgRes.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        mime = contentType;
      }
    } catch (err: any) {
      return {
        success: false,
        error: 'UPLOAD_FAILED',
        details: `Could not retrieve image for extraction: ${err.message}`,
        message: `Could not retrieve image for extraction: ${err.message}`,
        entries: [],
        records: [],
        warnings: [err.message],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }
  }

  if (!base64Data) {
    return {
      success: false,
      error: 'UPLOAD_FAILED',
      details: 'Neither image base64 data nor reachable image URL was provided.',
      message: 'No image data was received by the extraction pipeline.',
      entries: [],
      records: [],
      warnings: ['Missing image payload.'],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }

  // Strip prefix data URL if present
  if (base64Data.includes(';base64,')) {
    const parts = base64Data.split(';base64,');
    base64Data = parts[1];
    const mimeMatch = parts[0].match(/data:(image\/[a-zA-Z0-9.+_-]+)/);
    if (mimeMatch) mime = mimeMatch[1];
  }

  // Preprocessing: decode base64 to buffer and validate magic bytes & bounds
  let imageBuffer: Buffer;
  try {
    imageBuffer = Buffer.from(base64Data, 'base64');
  } catch (decErr: any) {
    return {
      success: false,
      error: 'INVALID_IMAGE',
      details: `Failed to decode base64 image data: ${decErr.message}`,
      message: 'Provided image data is corrupted or invalid base64.',
      entries: [],
      records: [],
      warnings: ['Invalid base64 payload.'],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }

  if (imageBuffer.length === 0) {
    return {
      success: false,
      error: 'INVALID_IMAGE',
      details: 'Image buffer is 0 bytes.',
      message: 'Uploaded file appears to be empty (0 bytes).',
      entries: [],
      records: [],
      warnings: ['Zero byte image.'],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }

  if (imageBuffer.length > 15 * 1024 * 1024) {
    const sizeMB = (imageBuffer.length / (1024 * 1024)).toFixed(1);
    return {
      success: false,
      error: 'INVALID_IMAGE',
      details: `File size (${sizeMB} MB) exceeds maximum allowed limit of 15 MB.`,
      message: `File size (${sizeMB} MB) exceeds maximum allowed limit of 15 MB.`,
      entries: [],
      records: [],
      warnings: ['Image size exceeds 15 MB.'],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }

  // Magic bytes check (allow mock strings in test environment)
  const isMockEnv = process.env.MOCK_CUTOFF_EXTRACTION === 'true' || process.env.NODE_ENV === 'test';
  const magicCheck = validateImageBufferMagicBytes(imageBuffer);
  if (!magicCheck.valid && !isMockEnv) {
    return {
      success: false,
      error: 'INVALID_IMAGE',
      details: magicCheck.error || 'Corrupted or unrecognized image format header bytes.',
      message: 'Uploaded file is not a valid JPG, PNG, or WEBP image.',
      entries: [],
      records: [],
      warnings: [magicCheck.error || 'Unrecognized image headers.'],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }
  if (magicCheck.valid && magicCheck.detectedMime) {
    mime = magicCheck.detectedMime;
  }

  // Log in development mode
  if (process.env.NODE_ENV === 'development') {
    try {
      console.log('[CUTOFF_EXTRACTION_DEV]', {
        mimeType: mime,
        byteSize: imageBuffer.length,
        context: params.context,
        hasGeminiKey: Boolean(geminiApiKey),
        hasOpenAiKey: Boolean(openaiApiKey),
      });
    } catch {
      // safe logging ignore
    }
  }

  // 2. Check for mock mode for automated test suites / offline testing
  if (process.env.MOCK_CUTOFF_EXTRACTION === 'true') {
    return executeMockExtraction(base64Data, params.context);
  }

  // 3. Check if an AI provider is configured
  if (!geminiApiKey && !openaiApiKey) {
    return {
      success: false,
      error: 'AI_PROVIDER_NOT_CONFIGURED',
      details: 'No AI Vision provider is configured. Please configure GEMINI_API_KEY in .env.local to enable automated cutoff extraction.',
      message: 'AI Extraction requires GEMINI_API_KEY. Configure it in .env.local or use manual entry / Save Image Only.',
      entries: [],
      records: [],
      warnings: ['No vision provider configured.'],
      confidence_summary: {
        total_records: 0,
        high_confidence: 0,
        needs_review_count: 0,
      },
    };
  }

  // 4. Call Provider (Gemini first, then OpenAI fallback)
  if (geminiApiKey) {
    return callGeminiVision(geminiApiKey, base64Data, mime, params.context);
  } else {
    return callOpenAiVision(openaiApiKey!, base64Data, mime, params.context);
  }
}

/**
 * Call Google Gemini Vision REST API
 */
async function callGeminiVision(
  apiKey: string,
  base64Data: string,
  mimeType: string,
  context?: CutoffExtractionContext
): Promise<CutoffExtractionResponse> {
  const primaryModel = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
  const candidateModels = [primaryModel, 'gemini-3.6-flash', 'gemini-2.5-flash'];
  // Deduplicate
  const modelsToTry = Array.from(new Set(candidateModels));

  const promptUser = `
Examine this official examination cutoff table image carefully.
Context Hint:
- Organization/Exam: ${context?.org || context?.title || 'Competitive Exam'}
- Expected Year: ${context?.year || 'Visibly read from image'}
- Stage: ${context?.stage || 'Visibly read from image'}

Extract all valid cutoff scores according to the rules. Return JSON ONLY matching schema.
`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: CUTOFF_EXTRACTION_SYSTEM_PROMPT + '\n\n' + promptUser },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      response_mime_type: 'application/json',
    },
  };

  let lastErrorDetails = '';

  for (const model of modelsToTry) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('[CUTOFF_EXTRACTION_DEV] Invoking Gemini Vision model:', model);
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastErrorDetails = `Gemini API (${model}) status ${res.status}: ${errText.substring(0, 200)}`;
        if (process.env.NODE_ENV === 'development') {
          console.warn('[CUTOFF_EXTRACTION_DEV] Gemini model error:', model, res.status, errText.substring(0, 200));
        }
        // If 404 model not found, try next candidate model
        if (res.status === 404) {
          continue;
        }
        return {
          success: false,
          error: 'AI_EXTRACTION_FAILED',
          details: lastErrorDetails,
          message: 'Gemini vision service could not process the table image.',
          entries: [],
          records: [],
          warnings: [lastErrorDetails],
          confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
        };
      }

      const resJson = await res.json();
      const candidateText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!candidateText) {
        return {
          success: false,
          error: 'EMPTY_EXTRACTION',
          details: 'Gemini model returned an empty text response.',
          message: 'Gemini model returned an empty response.',
          entries: [],
          records: [],
          warnings: ['Empty candidate text in Gemini response.'],
          confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
        };
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('[CUTOFF_EXTRACTION_DEV] Raw candidate text length:', candidateText.length);
      }

      return parseAiJsonResponse(candidateText, 'gemini', context?.year);
    } catch (err: any) {
      lastErrorDetails = err.message || 'Network error calling Gemini API';
    }
  }

  return {
    success: false,
    error: 'AI_EXTRACTION_FAILED',
    details: lastErrorDetails || 'Failed to call Gemini Vision models.',
    message: 'Failed to contact Gemini vision service.',
    entries: [],
    records: [],
    warnings: [lastErrorDetails],
    confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
  };
}

/**
 * Call OpenAI Vision REST API (gpt-4o-mini / gpt-4o)
 */
async function callOpenAiVision(
  apiKey: string,
  base64Data: string,
  mimeType: string,
  context?: CutoffExtractionContext
): Promise<CutoffExtractionResponse> {
  const url = 'https://api.openai.com/v1/chat/completions';
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const promptUser = `
Examine this official examination cutoff table image carefully.
Context Hint:
- Organization/Exam: ${context?.org || context?.title || 'Competitive Exam'}
- Expected Year: ${context?.year || 'Visibly read from image'}
- Stage: ${context?.stage || 'Visibly read from image'}

Extract all valid cutoff scores according to system instructions. Output JSON ONLY.
`;

  const requestBody = {
    model,
    response_format: { type: 'json_object' },
    temperature: 0.1,
    messages: [
      {
        role: 'system',
        content: CUTOFF_EXTRACTION_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: promptUser },
          {
            type: 'image_url',
            image_url: {
              url: `data:${mimeType};base64,${base64Data}`,
            },
          },
        ],
      },
    ],
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        success: false,
        error: 'AI_EXTRACTION_FAILED',
        details: `OpenAI API returned status ${res.status}: ${errText.substring(0, 200)}`,
        message: 'OpenAI vision service could not process the table image.',
        entries: [],
        records: [],
        warnings: [`OpenAI status ${res.status}`],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }

    const resJson = await res.json();
    const candidateText = resJson?.choices?.[0]?.message?.content;
    if (!candidateText) {
      return {
        success: false,
        error: 'EMPTY_EXTRACTION',
        details: 'OpenAI model returned empty response text.',
        message: 'OpenAI model returned empty response.',
        entries: [],
        records: [],
        warnings: ['Empty candidate text in OpenAI response.'],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }

    return parseAiJsonResponse(candidateText, 'openai', context?.year);
  } catch (err: any) {
    return {
      success: false,
      error: 'AI_EXTRACTION_FAILED',
      details: err.message || 'Network error calling OpenAI API',
      message: 'Failed to contact OpenAI vision service.',
      entries: [],
      records: [],
      warnings: [err.message],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }
}

/**
 * Mock table extractor for automated tests or offline sandbox environments.
 */
function executeMockExtraction(
  base64Data: string,
  context?: CutoffExtractionContext
): CutoffExtractionResponse {
  // If base64 has encoded text or test instructions, handle accordingly
  const fallbackYear = context?.year || new Date().getFullYear();
  const mockJson = JSON.stringify({
    raw_title: `${context?.org || 'Official Exam'} Cutoff Table`,
    detected_year: fallbackYear,
    detected_stage: context?.stage || 'CBT-1',
    entries: [
      {
        year: fallbackYear,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'UR',
        cutoffValue: 76.34,
      },
      {
        year: fallbackYear,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'OBC',
        cutoffValue: 71.50,
      },
      {
        year: fallbackYear,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'EWS',
        cutoffValue: 69.25,
      },
      {
        year: fallbackYear,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'SC',
        cutoffValue: 62.80,
      },
      {
        year: fallbackYear,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'ST',
        cutoffValue: 58.40,
      },
    ],
    warnings: [],
  });

  return parseAiJsonResponse(mockJson, 'mock', fallbackYear);
}


