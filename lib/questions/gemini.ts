import { parseAiJson } from './aiQuestions';

/** An AI failure with a message the admin can act on. */
export class AiError extends Error {
  constructor(message: string, readonly status: number, readonly canRetry = false) {
    super(message);
  }
}

/** Sends a prompt (and optionally a PDF) to Gemini and returns its JSON reply. Server only. */
export async function askGemini(prompt: string, pdf?: Buffer): Promise<any> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiError('AI reading is not set up: GEMINI_API_KEY is missing on the server.', 503);
  }
  const model = process.env.GEMINI_OCR_MODEL || 'gemini-2.5-flash';
  const parts: unknown[] = [{ text: prompt }];
  if (pdf) parts.unshift({ inlineData: { mimeType: 'application/pdf', data: pdf.toString('base64') } });

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      }),
      signal: AbortSignal.timeout(110_000),
    });
  } catch (err) {
    console.error('[AI questions] Request failed:', err);
    throw new AiError('The AI did not answer in time.', 504, true);
  }

  if (!res.ok) {
    console.error('[AI questions] Gemini error:', res.status, (await res.text()).slice(0, 500));
    if (res.status === 429) throw new AiError('The AI limit is used up for now. Wait a minute and try again.', 429, true);
    if (res.status === 404) throw new AiError(`The AI model "${model}" is not available. Set GEMINI_OCR_MODEL to a current one.`, 502);
    if (res.status < 500) throw new AiError(`The AI refused the request (${res.status}). Check GEMINI_API_KEY.`, 502);
    throw new AiError(`The AI service failed (${res.status}).`, 502, true);
  }

  const candidate = (await res.json())?.candidates?.[0];
  const text = (candidate?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || '').join('');
  // A reply that stopped early has lost questions: never use half of it
  if (candidate?.finishReason !== 'STOP' || !text) {
    throw new AiError(`The AI could not finish reading (${candidate?.finishReason || 'no reply'}).`, 502, true);
  }
  try {
    return parseAiJson(text);
  } catch {
    throw new AiError('The AI sent an unreadable reply.', 502, true);
  }
}
