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
  normalizeCategoryKey,
  parseAiJsonResponse,
  type CutoffExtractionResponse,
} from './cutoffImportPipeline';

export { parseAiJsonResponse, type CutoffExtractionResponse };

export interface CutoffExtractionContext {
  org?: string;
  title?: string;
  stage?: string;
  year?: number;
}

const CUTOFF_EXTRACTION_SYSTEM_PROMPT = `
You are an expert OCR and data structuring AI specialized in Indian Government & Public Recruitment exam cutoff tables (RRB, SSC, UPSC, State PSCs, Banking, Engineering exams).

TASK:
Analyze the provided official cutoff table image and extract structured cutoff scores for every Zone/Region, Discipline/Post/Stream, and Category (UR, OBC, EWS, SC, ST, etc.).

STRICT EXTRACTION RULES:
1. NEVER INVENT, GUESS, OR HALLUCINATE ANY NUMBER OR SCORE.
2. If a score cell is blurry, low contrast, torn, or partially obscured, set "confidence": "low", "needs_review": true, and provide a clear "review_reason" (e.g. "Low contrast score in table cell").
3. If a cell contains "-", "NIL", "NA", "No Vacancy", or is blank, DO NOT extract a record for that category.
4. Normalization:
   - Identify categories (UR, GEN, OPEN, OBC, OBC-NCL, EWS, SC, ST, PWD, ESM).
   - If a category is unfamiliar, still extract it and flag "needs_review": true.
5. If table has multiple zones (e.g. RRB Mumbai, RRB Kolkata, Allahabad) or disciplines (Civil, Electrical, Mechanical), extract each as separate records.
6. Extract numeric cutoff_value as a decimal/float number (e.g. 74.25).
7. Extract max_marks if explicitly stated in headers (e.g. 100, 150, 200). If not stated, set null.

RESPONSE FORMAT:
You must output ONLY valid JSON matching this exact schema:
{
  "raw_title": "string or null (e.g. CEN 01/2024 Cutoff Marks for Junior Engineer)",
  "detected_year": number or null (e.g. 2024),
  "detected_stage": "string or null (e.g. CBT-1, CBT-2, Final)",
  "records": [
    {
      "year": number (e.g. 2024),
      "stage": "string or null",
      "zone": "string (e.g. Mumbai, Chandigarh, All Zones)",
      "discipline": "string (e.g. Civil Engineering, Track Machine, General)",
      "post": "string or null",
      "category": "string (e.g. UR, OBC, EWS, SC, ST)",
      "cutoff_value": number (e.g. 68.50),
      "max_marks": number or null,
      "confidence": "high" | "medium" | "low",
      "needs_review": boolean,
      "review_reason": "string or null"
    }
  ]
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

  // 1. Check if an AI provider is configured
  if (!geminiApiKey && !openaiApiKey) {
    return {
      success: false,
      error: 'AI_PROVIDER_NOT_CONFIGURED',
      message: 'No AI Vision provider is configured. Please configure GEMINI_API_KEY in .env.local to enable automated cutoff extraction.',
      records: [],
      confidence_summary: {
        total_records: 0,
        high_confidence: 0,
        needs_review_count: 0,
      },
    };
  }

  // 2. Prepare base64 and mime type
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
        error: 'IMAGE_FETCH_FAILED',
        message: `Could not retrieve image for extraction: ${err.message}`,
        records: [],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }
  }

  if (!base64Data) {
    return {
      success: false,
      error: 'NO_IMAGE_DATA',
      message: 'Neither image base64 data nor reachable image URL was provided.',
      records: [],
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

  // 3. Call Provider (Gemini first, then OpenAI fallback)
  if (geminiApiKey) {
    return callGeminiVision(geminiApiKey, base64Data, mime, params.context);
  } else {
    return callOpenAiVision(openaiApiKey!, base64Data, mime, params.context);
  }
}

/**
 * Call Google Gemini Vision REST API (gemini-3.6-flash)
 */
async function callGeminiVision(
  apiKey: string,
  base64Data: string,
  mimeType: string,
  context?: CutoffExtractionContext
): Promise<CutoffExtractionResponse> {
  const model = 'gemini-3.6-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const promptUser = `
Examine this official cutoff table image carefully.
Context Hint:
- Organization/Exam: ${context?.org || context?.title || 'Competitive Exam'}
- Default Expected Year: ${context?.year || 'Detect from image'}
- Stage: ${context?.stage || 'Detect from image'}

Extract all valid cutoff scores according to system instructions. Output JSON ONLY.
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

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        success: false,
        error: 'GEMINI_API_ERROR',
        message: `Gemini API returned status ${res.status}: ${errText.substring(0, 300)}`,
        records: [],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }

    const resJson = await res.json();
    const candidateText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      return {
        success: false,
        error: 'EMPTY_AI_RESPONSE',
        message: 'Gemini model returned empty text response.',
        records: [],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }

    return parseAiJsonResponse(candidateText, 'gemini', context?.year);
  } catch (err: any) {
    return {
      success: false,
      error: 'GEMINI_NETWORK_ERROR',
      message: err.message || 'Network error calling Gemini API',
      records: [],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }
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
  const model = 'gpt-4o-mini';

  const promptUser = `
Examine this official cutoff table image carefully.
Context Hint:
- Organization/Exam: ${context?.org || context?.title || 'Competitive Exam'}
- Default Expected Year: ${context?.year || 'Detect from image'}
- Stage: ${context?.stage || 'Detect from image'}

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
        error: 'OPENAI_API_ERROR',
        message: `OpenAI API returned status ${res.status}: ${errText.substring(0, 300)}`,
        records: [],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }

    const resJson = await res.json();
    const candidateText = resJson?.choices?.[0]?.message?.content;
    if (!candidateText) {
      return {
        success: false,
        error: 'EMPTY_AI_RESPONSE',
        message: 'OpenAI model returned empty response text.',
        records: [],
        confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
      };
    }

    return parseAiJsonResponse(candidateText, 'openai', context?.year);
  } catch (err: any) {
    return {
      success: false,
      error: 'OPENAI_NETWORK_ERROR',
      message: err.message || 'Network error calling OpenAI API',
      records: [],
      confidence_summary: { total_records: 0, high_confidence: 0, needs_review_count: 0 },
    };
  }
}

