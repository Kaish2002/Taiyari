// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { filterActiveNotifications, getNotificationItemStatus, type BaseNotificationItem as NotificationItem } from '../notificationsSchedule.ts';

test('1. filterActiveNotifications excludes disabled items', () => {
  const items: NotificationItem[] = [
    { id: '1', text: 'Active item', url: '/test', enabled: true, order: 1 },
    { id: '2', text: 'Disabled item', url: '/test', enabled: false, order: 2 },
  ];
  const active = filterActiveNotifications(items);
  assert.equal(active.length, 1);
  assert.equal(active[0].id, '1');
});

test('2. filterActiveNotifications filters by startDate and endDate accurately', () => {
  const fixedNow = new Date('2026-09-15T12:00:00Z');

  const items: NotificationItem[] = [
    {
      id: 'past-expired',
      text: 'Expired item',
      url: '/test',
      enabled: true,
      order: 1,
      startDate: '2026-09-01T00:00:00Z',
      endDate: '2026-09-10T00:00:00Z',
    },
    {
      id: 'current-active',
      text: 'Currently active',
      url: '/test',
      enabled: true,
      order: 2,
      startDate: '2026-09-10T00:00:00Z',
      endDate: '2026-09-20T00:00:00Z',
    },
    {
      id: 'future-scheduled',
      text: 'Future scheduled',
      url: '/test',
      enabled: true,
      order: 3,
      startDate: '2026-09-25T00:00:00Z',
      endDate: '2026-09-30T00:00:00Z',
    },
    {
      id: 'unbounded',
      text: 'No start/end date',
      url: '/test',
      enabled: true,
      order: 4,
    },
  ];

  const active = filterActiveNotifications(items, fixedNow);
  assert.equal(active.length, 2);
  assert.deepEqual(active.map((it) => it.id), ['current-active', 'unbounded']);
});

test('3. filterActiveNotifications sorts active items by order ascending', () => {
  const items: NotificationItem[] = [
    { id: '3', text: 'Third', url: '/test', enabled: true, order: 3 },
    { id: '1', text: 'First', url: '/test', enabled: true, order: 1 },
    { id: '2', text: 'Second', url: '/test', enabled: true, order: 2 },
  ];
  const active = filterActiveNotifications(items);
  assert.deepEqual(active.map((it) => it.id), ['1', '2', '3']);
});

test('4. getNotificationItemStatus returns correct label and badge class', () => {
  const fixedNow = new Date('2026-09-15T12:00:00Z');

  const disabledItem: NotificationItem = { id: '1', text: 'D', url: '', enabled: false, order: 1 };
  assert.equal(getNotificationItemStatus(disabledItem, fixedNow).status, 'disabled');

  const scheduledItem: NotificationItem = {
    id: '2',
    text: 'S',
    url: '',
    enabled: true,
    order: 2,
    startDate: '2026-09-20T00:00:00Z',
  };
  assert.equal(getNotificationItemStatus(scheduledItem, fixedNow).status, 'scheduled');

  const expiredItem: NotificationItem = {
    id: '3',
    text: 'E',
    url: '',
    enabled: true,
    order: 3,
    endDate: '2026-09-10T00:00:00Z',
  };
  assert.equal(getNotificationItemStatus(expiredItem, fixedNow).status, 'expired');

  const activeItem: NotificationItem = {
    id: '4',
    text: 'A',
    url: '',
    enabled: true,
    order: 4,
    startDate: '2026-09-01T00:00:00Z',
    endDate: '2026-09-30T00:00:00Z',
  };
  assert.equal(getNotificationItemStatus(activeItem, fixedNow).status, 'active');
});
