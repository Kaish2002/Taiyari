/**
 * Chooses the Gemini model. Google retires models every few months, sometimes before the
 * announced date, so no name is fixed here: the API says which ones this key may use, and a
 * model that is gone, overloaded or out of quota is skipped for the next one. Server only.
 */
const API = 'https://generativelanguage.googleapis.com/v1beta';
const LIST_TTL_MS = 60 * 60 * 1000;
const MAX_MODELS = 4;
/** Google points this name at its current Flash model; used when the list cannot be read. */
const LATEST = 'gemini-flash-latest';

interface ListedModel {
  name: string;
  supportedGenerationMethods?: string[];
}

const versionOf = (model: string) => Number(model.match(/^gemini-(\d+(?:\.\d+)?)-/)?.[1] ?? NaN);

/** Finished Flash models, newest first, then the "latest" name, then the smaller Flash-Lite ones. */
export function rankModels(models: ListedModel[]): string[] {
  const names = models.filter((m) => m.supportedGenerationMethods?.includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
  const newest = (pattern: RegExp) => names.filter((n) => pattern.test(n)).sort((a, b) => versionOf(b) - versionOf(a));
  return [...newest(/^gemini-\d+(\.\d+)?-flash$/), LATEST, ...newest(/^gemini-\d+(\.\d+)?-flash-lite$/)];
}

let listed: { key: string; at: number; models: string[] } | null = null;
const retired = new Set<string>();

/** Models to try, best first. A model named in the settings goes first for as long as it works. */
export async function geminiCandidates(apiKey: string, preferred?: string): Promise<string[]> {
  if (listed?.key !== apiKey || Date.now() - listed.at > LIST_TTL_MS) {
    try {
      const res = await fetch(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': apiKey }, cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      listed = { key: apiKey, at: Date.now(), models: rankModels((await res.json()).models || []) };
      retired.clear();
    } catch (err) {
      console.warn('[gemini] model list not available:', err instanceof Error ? err.message : err);
    }
  }
  const all = [...new Set([...(preferred ? [preferred] : []), ...(listed?.key === apiKey ? listed.models : [LATEST])])];
  const working = all.filter((m) => !retired.has(m));
  return (working.length > 0 ? working : all).slice(0, MAX_MODELS);
}

/** generateContent on the first model that answers. The reply may still be an error, for the caller to explain. */
export async function generateContent(
  apiKey: string,
  body: { contents: unknown[]; generationConfig?: Record<string, unknown> },
  options: { preferred?: string; signal?: AbortSignal } = {}
): Promise<{ res: Response; model: string }> {
  const models = await geminiCandidates(apiKey, options.preferred);
  const ask = (model: string, thinksLess: boolean) =>
    fetch(`${API}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      // Reading a page needs little thought, and long thought runs into the time limit
      body: JSON.stringify(thinksLess ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: { thinkingLevel: 'LOW' } } } : body),
      signal: options.signal,
      cache: 'no-store',
    });

  let last: { res: Response; model: string } | null = null;
  for (const model of models) {
    // Older models refuse the setting
    const thinksLess = model === LATEST || versionOf(model) >= 3;
    let res = await ask(model, thinksLess);
    if (res.status === 400 && thinksLess) {
      const plain = await ask(model, false);
      if (plain.ok) res = plain;
    }
    last = { res, model };
    if (res.status === 404) retired.add(model);
    if (![404, 429, 503].includes(res.status)) break;
    console.warn(`[gemini] ${model} answered ${res.status}, trying the next model`);
  }
  return last!;
}
