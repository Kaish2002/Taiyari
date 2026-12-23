import test from 'node:test';
import assert from 'node:assert/strict';
import { findPicture, swapCsvPictures, swapPictures, toCsv } from '../zipPictures.ts';
import { matchesRasterMagicBytes, rasterTypeOf } from '../../uploads/rasterImages.ts';
import { parseCSV } from '../../utils/csvHelper.ts';

const stored = (name: string) => `https://x/${name}`;

test('pictures are swapped wherever a question file may name them', () => {
  const file = {
    questions: [
      {
        question_text: 'See images/q1.png',
        question_image: 'images/q1.png',
        explanation_image_path: 'images/s1.png',
        option_a_image: 'images/a.png',
        options: [{ text: 'x', option_image: 'images/b.png' }, { text: 'y', image: null }],
        has_image: true,
      },
      { image_url: 'q2.png', options: { A: { text: '', image: 'c.png' }, B: 'plain' }, option_images: { D: 'd.png' } },
    ],
  };
  const [one, two] = swapPictures(file, stored).questions as any[];
  assert.equal(one.question_text, 'See images/q1.png');
  assert.equal(one.question_image, 'https://x/images/q1.png');
  assert.equal(one.explanation_image_path, 'https://x/images/s1.png');
  assert.equal(one.option_a_image, 'https://x/images/a.png');
  assert.deepEqual(one.options, [{ text: 'x', option_image: 'https://x/images/b.png' }, { text: 'y', image: null }]);
  assert.equal(one.has_image, true);
  assert.equal(two.image_url, 'https://x/q2.png');
  assert.deepEqual(two.options, { A: { text: '', image: 'https://x/c.png' }, B: 'plain' });
  assert.equal(two.option_images.D, 'https://x/d.png');
});

test('addresses, embedded pictures and blanks are left alone', () => {
  const q = { question_image: 'https://a/b.png', explanation_image: 'data:image/png;base64,AA', image: '' };
  assert.deepEqual(swapPictures(q, stored), q);
});

test('a CSV keeps its text and gets its pictures', () => {
  const table = parseCSV('question,Question Image,option_a\n"Say ""hi"", now",q1.png,1\nNo picture,,2');
  const back = parseCSV(toCsv(swapCsvPictures(table, stored)));
  assert.deepEqual(back, [
    ['question', 'Question Image', 'option_a'],
    ['Say "hi", now', 'https://x/q1.png', '1'],
    ['No picture', '', '2'],
  ]);
});

test('a picture is found by its path, inside a folder, or by its name when only one fits', () => {
  const paths = ['neet/images/q1.png', 'neet/images/q2.png', 'other/q2.png'];
  assert.equal(findPicture(paths, 'neet/images/q1.png'), 'neet/images/q1.png');
  assert.equal(findPicture(paths, './images/q2.png'), 'neet/images/q2.png');
  assert.equal(findPicture(paths, 'q1.png'), 'neet/images/q1.png');
  assert.equal(findPicture(paths, 'q2.png'), null);
  assert.equal(findPicture(paths, 'q3.png'), null);
});

test('only real raster pictures pass', () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d', 'hex');
  assert.deepEqual(rasterTypeOf('images/Q1.PNG'), { extension: 'png', mimeType: 'image/png' });
  assert.equal(rasterTypeOf('images/q1.svg'), null);
  assert.equal(matchesRasterMagicBytes(png, 'image/png'), true);
  assert.equal(matchesRasterMagicBytes(png, 'image/jpeg'), false);
});
