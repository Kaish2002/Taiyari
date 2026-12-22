import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = (dir: string): string[] =>
  fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'node_modules' || e.name === '__tests__' ? [] : files(`${dir}/${e.name}`)) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []
  );

/** Files that read answers with the server key. Everything else runs as the visitor, who may not read them. */
const SERVER_ONLY = [
  'app/api/admin/',
  'app/api/practice/solutions/route.ts',
  'lib/questions/publicAnswers.ts',
  'lib/pdf/',
];

test('no page asks the database for answers as the visitor', () => {
  // A column list with an answer column in it: "explanation," or "correct_option," on its own or after another column
  const inSelect = /select\(\s*(?:`[^`]*|'[^']*|"[^"]*)\b(?:correct_option|explanation(?:_hi|_image_path)?)\b/;
  const offenders = [...files('app'), ...files('components'), ...files('lib'), ...files('mobile/app'), ...files('mobile/src')]
    .filter((f) => !SERVER_ONLY.some((s) => f.startsWith(s)))
    .filter((f) => inSelect.test(fs.readFileSync(path.join(root, f), 'utf8')));
  assert.deepEqual(offenders, []);
});

test('shared column lists have no answers', () => {
  for (const [file, name] of [['lib/taxonomy.ts', 'QUESTION_SELECT_FIELDS'], ['lib/admin/browserColumns.ts', 'QUESTION_BROWSER_COLUMNS'], ['app/exams/[slug]/pyqs/[year]/[tier]/[shift]/page.tsx', 'PYQ_PAPER_WITH_QUESTIONS_SELECT']]) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const start = source.indexOf(`const ${name}`);
    assert.ok(start >= 0, `${name} exists`);
    assert.doesNotMatch(source.slice(start, source.indexOf(';', start)), /correct_option|explanation/);
  }
});
