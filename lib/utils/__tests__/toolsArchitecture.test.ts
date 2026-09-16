// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LIVE_FORM_TOOLS, ALL_TOOLS } from '../../tools/toolsData.ts';

test('1. DEFAULT_LIVE_FORM_TOOLS contains Age Calculator and CGPA Calculator', () => {
  assert.equal(DEFAULT_LIVE_FORM_TOOLS.length, 2);

  const ageTool = DEFAULT_LIVE_FORM_TOOLS.find((t) => t.slug === 'age-calculator');
  assert.ok(ageTool, 'Age Calculator should exist in default tools');
  assert.equal(ageTool.title, 'Age Calculator');
  assert.equal(ageTool.href, '/age-calculator');
  assert.ok(ageTool.description.includes('age'));
  assert.ok(ageTool.icon, 'Age Calculator must have an icon');

  const cgpaTool = DEFAULT_LIVE_FORM_TOOLS.find((t) => t.slug === 'cgpa-calculator');
  assert.ok(cgpaTool, 'CGPA Calculator should exist in default tools');
  assert.equal(cgpaTool.title, 'CGPA Calculator');
  assert.equal(cgpaTool.href, '/cgpa-calculator');
  assert.ok(cgpaTool.description.includes('CGPA'));
  assert.ok(cgpaTool.icon, 'CGPA Calculator must have an icon');
});

test('2. ALL_TOOLS registry contains all default tools and prepares for /tools hub', () => {
  assert.ok(ALL_TOOLS.length >= 2, 'ALL_TOOLS should have at least the primary 2 tools');
  const slugs = ALL_TOOLS.map((t) => t.slug);
  assert.ok(slugs.includes('age-calculator'));
  assert.ok(slugs.includes('cgpa-calculator'));

  // Ensure every tool has valid title, href, description and icon
  for (const tool of ALL_TOOLS) {
    assert.ok(tool.slug && tool.slug.length > 0, `Tool slug must not be empty`);
    assert.ok(tool.title && tool.title.length > 0, `Tool title must not be empty for ${tool.slug}`);
    assert.ok(tool.href && tool.href.startsWith('/'), `Tool href must start with / for ${tool.slug}`);
    assert.ok(tool.description && tool.description.length > 0, `Tool description must not be empty for ${tool.slug}`);
    assert.ok(tool.icon, `Tool icon must be defined for ${tool.slug}`);
  }
});

test('3. Slugs in toolsData are unique without duplicate IDs', () => {
  const slugs = ALL_TOOLS.map((t) => t.slug);
  const uniqueSlugs = new Set(slugs);
  assert.equal(slugs.length, uniqueSlugs.size, 'All tool slugs must be unique');
});
