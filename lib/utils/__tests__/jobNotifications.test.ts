// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildJobNotifications, getStripItems } from '../jobNotifications.ts';

const now = new Date('2026-12-26T06:00:00Z');
const form = (id, over = {}) => ({
  id, slug: id, title: `Form ${id}`, vacancies: '1375', status: 'published', publication_status: 'published',
  application_start_date: '2026-12-01', application_last_date: '2027-01-20', created_at: '2026-12-10T00:00:00Z', ...over,
});
const custom = (id, over = {}) => ({ id, text: id, url: '/pyqs', enabled: true, order: 1, ...over });
const urls = (items) => items.map((item) => item.url);

test('shows the 3 newest forms, and a new form pushes out the oldest', () => {
  const forms = [1, 2, 3, 4].map((day) => form(`d${day}`, { created_at: `2026-12-0${day}T00:00:00Z` }));
  assert.deepEqual(urls(buildJobNotifications(forms, { now })), ['/live-forms/d4', '/live-forms/d3', '/live-forms/d2']);
  const added = [...forms, form('new', { created_at: '2026-12-25T00:00:00Z' })];
  assert.deepEqual(urls(buildJobNotifications(added, { now })), ['/live-forms/new', '/live-forms/d4', '/live-forms/d3']);
});

test('leaves out closed, draft and archived forms', () => {
  const forms = [
    form('closed', { application_last_date: '2026-12-25' }),
    form('draft', { status: 'draft' }),
    form('hidden', { publication_status: 'draft' }),
    form('archived', { status: 'archived' }),
    form('last-day', { application_last_date: '2026-12-26' }),
  ];
  assert.deepEqual(urls(buildJobNotifications(forms, { now })), ['/live-forms/last-day']);
});

test('a draft published later counts from its publish date', () => {
  const forms = [form('a', { created_at: '2026-12-20T00:00:00Z' }), form('b', { created_at: '2026-11-01T00:00:00Z', published_at: '2026-12-24T00:00:00Z' })];
  assert.equal(buildJobNotifications(forms, { now })[0].url, '/live-forms/b');
});

test('writes posts and the date that matters', () => {
  const text = (over) => buildJobNotifications([form('x', over)], { now })[0].text;
  assert.equal(text({}), 'Form x: 1,375 Posts, Apply by 20 Jan 2027');
  assert.equal(text({ application_start_date: '2027-01-01', vacancies: null }), 'Form x: Apply from 1 Jan 2027');
  assert.equal(text({ vacancies: 'No posts' }), 'Form x: Apply by 20 Jan 2027');
});

test('custom items come first and replace the automatic item for the same form', () => {
  const settings = { items: [custom('c', { url: '/live-forms/a' }), custom('off', { enabled: false })] };
  const items = getStripItems(settings, [form('a'), form('b')], now);
  assert.deepEqual(urls(items), ['/live-forms/a', '/live-forms/b']);
  assert.equal(items[0].id, 'c');
});

test('with the option off or no custom items, only the other kind shows', () => {
  assert.deepEqual(getStripItems({ items: [], autoJobs: false }, [form('a')], now), []);
  assert.deepEqual(urls(getStripItems({ items: [] }, [form('a')], now)), ['/live-forms/a']);
});
