// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateContent, rankModels } from '../geminiModels.ts';

const model = (name, methods = ['generateContent']) => ({ name: `models/${name}`, supportedGenerationMethods: methods });
const LIST = [
  model('gemini-2.5-flash'), model('gemini-3.8-flash'), model('gemini-3.6-flash'), model('gemini-3.5-flash-lite'), model('gemini-10-flash'),
  model('gemini-3.9-flash-preview-11-2026'), model('gemini-3.8-flash-image'), model('gemini-3.8-pro'), model('gemini-embedding-2', ['embedContent']),
];

/** Answers the list, then each model with the given status; keeps what was sent. */
function fakeGoogle(statuses, list = LIST) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('/models?')) return list ? Response.json({ models: list }) : new Response('', { status: 403 });
    const name = String(url).match(/models\/(.+):generateContent/)[1];
    const thinks = JSON.parse(init.body).generationConfig?.thinkingConfig;
    calls.push(name + (thinks ? '' : ' plain'));
    const status = typeof statuses[name] === 'function' ? statuses[name](thinks) : statuses[name] ?? 200;
    return new Response('{}', { status });
  };
  return calls;
}

test('GEMINI-1: finished Flash models, newest first; no previews, pictures or costly ones', () => {
  assert.deepEqual(rankModels(LIST), ['gemini-10-flash', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite']);
});

test('GEMINI-2: a retired, busy or used-up model gives way to the next', async () => {
  const calls = fakeGoogle({ old: 404, 'gemini-10-flash': 429, 'gemini-3.8-flash': 503 });
  const { res, model: used } = await generateContent('key-2', { contents: [] }, { preferred: 'old' });
  assert.equal(res.status, 200);
  assert.equal(used, 'gemini-3.6-flash');
  await generateContent('key-2', { contents: [] }, { preferred: 'old' });
  assert.equal(calls.filter((c) => c.startsWith('old')).length, 1, 'a retired model is not asked again');
});

test('GEMINI-3: a bad key stops at once, and an unknown setting is left out', async () => {
  let calls = fakeGoogle({ 'gemini-10-flash': 403 });
  assert.equal((await generateContent('key-3', { contents: [] })).res.status, 403);
  assert.equal(calls.length, 1);
  calls = fakeGoogle({ 'gemini-10-flash': (thinks) => (thinks ? 400 : 200) });
  assert.equal((await generateContent('key-4', { contents: [] })).res.status, 200);
  assert.deepEqual(calls, ['gemini-10-flash', 'gemini-10-flash plain']);
});

test('GEMINI-4: works without the list', async () => {
  fakeGoogle({}, null);
  assert.equal((await generateContent('key-5', { contents: [] })).model, 'gemini-flash-latest');
});

test('GEMINI-5: no other file names a Gemini version', () => {
  for (const f of ['lib/questions/gemini.ts', 'lib/cutoffs/cutoffAiExtractor.ts', 'app/api/admin/ocr/extract/route.ts']) {
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /['"]gemini-\d/, f);
  }
});
