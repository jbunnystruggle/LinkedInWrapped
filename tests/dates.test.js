import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDate, idTime, localParts, zoneName, hourLabel, windowLabel, isValidTimeZone, monthDay } from '../js/dates.js';

const iso = d => d && d.toISOString();

test('parses every export date format as UTC', () => {
  const cases = {
    '2026-03-14 09:30:00 UTC': '2026-03-14T09:30:00.000Z',
    '2026-03-14 09:30:00': '2026-03-14T09:30:00.000Z',
    '2026/03/14 09:30:00 UTC': '2026-03-14T09:30:00.000Z',
    '2026-03-14T09:30:00Z': '2026-03-14T09:30:00.000Z',
    'Sat Mar 14 09:30:00 GMT 2026': '2026-03-14T09:30:00.000Z',
    'Sat Mar 14 09:30:00 UTC 2026': '2026-03-14T09:30:00.000Z',
    '14 Mar 2026': '2026-03-14T00:00:00.000Z',
    'Mar 14, 2026': '2026-03-14T00:00:00.000Z',
    '3/14/26, 9:30 AM': '2026-03-14T09:30:00.000Z',
    '3/14/26, 12:05 AM': '2026-03-14T00:05:00.000Z',
    '3/14/26, 12:05 PM': '2026-03-14T12:05:00.000Z',
    '3/14/2026, 9:30 PM': '2026-03-14T21:30:00.000Z',
  };
  for (const [s, want] of Object.entries(cases)) assert.equal(iso(parseDate(s)), want, s);
});

test('rejects empty and unknown dates', () => {
  for (const s of ['', '   ', null, 'yesterday', '14/14/14']) assert.equal(parseDate(s), null, String(s));
});

test('idTime reads the creation time from a post ID', () => {
  const ms = Date.parse('2026-05-01T12:34:56.789Z');
  const id = ((BigInt(ms) << 22n) | 123n).toString();
  assert.equal(idTime(id), ms);
  assert.equal(idTime('abc'), null);
  assert.equal(idTime('123'), null);
});

test('localParts converts to the user time zone, weekday 0 = Monday', () => {
  // Saturday 02:30 UTC is Friday evening in New York (EDT from 8 March 2026).
  const p = localParts(new Date('2026-03-14T02:30:00Z'), 'America/New_York');
  assert.deepEqual(p, { year: 2026, month: 2, day: 13, hour: 22, minute: 30, weekday: 4 });
  // Midnight is hour 0, not 24.
  assert.equal(localParts(new Date('2026-03-14T00:00:00Z'), 'UTC').hour, 0);
  assert.equal(localParts(new Date('2026-03-15T12:00:00Z'), 'UTC').weekday, 6);
  assert.equal(monthDay(p), 'March 13');
});

test('time zone names and validation', () => {
  assert.equal(zoneName('America/New_York'), 'Eastern');
  assert.equal(zoneName('Not/AZone'), 'Not/AZone');
  assert.equal(isValidTimeZone('Europe/Berlin'), true);
  assert.equal(isValidTimeZone('Mars/Olympus'), false);
});

test('hour and window labels', () => {
  assert.equal(hourLabel(0), '12 AM');
  assert.equal(hourLabel(12), '12 PM');
  assert.equal(hourLabel(13), '1 PM');
  assert.equal(windowLabel(7, 3), '7 to 10 AM');
  assert.equal(windowLabel(9, 3), '9 AM to 12 PM');
  assert.equal(windowLabel(11, 3), '11 AM to 2 PM');
  assert.equal(windowLabel(22, 3), '10 PM to 1 AM');
});
