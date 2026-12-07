import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, findHeader, rowsToObjects, readTable } from '../js/csv.js';

test('doubled quotes, commas and newlines inside quoted fields', () => {
  const rows = parseCSV('a,b\r\n"x, ""y""","line1\nline2"\r\n');
  assert.deepEqual(rows, [['a', 'b'], ['x, "y"', 'line1\nline2']]);
});

test('backslash mode reads \\" as a quote (Comments.csv)', () => {
  const text = 'Date,Link,Message\n2026-01-02 10:00:00,https://x,"She said \\"ship it\\", then left"\n';
  const rows = parseCSV(text, { backslash: true });
  assert.equal(rows[1][2], 'She said "ship it", then left');
  assert.equal(rows[1].length, 3);
});

test('backslash mode still accepts doubled quotes', () => {
  assert.equal(parseCSV('"a ""b"""', { backslash: true })[0][0], 'a "b"');
});

test('strips a byte-order mark and handles a missing final newline', () => {
  assert.deepEqual(parseCSV('﻿a,b\n1,2'), [['a', 'b'], ['1', '2']]);
});

test('finds a header row after a preamble (Connections.csv)', () => {
  const rows = parseCSV('Notes:\n"When exporting, some emails may be missing."\n\nFirst Name,Last Name,URL,Connected On\nSam,Lee,https://x,14 Mar 2026\n');
  const hi = findHeader(rows, ['First Name', 'Connected On']);
  assert.equal(hi, 3);
  assert.deepEqual(rowsToObjects(rows, hi), [{ 'First Name': 'Sam', 'Last Name': 'Lee', URL: 'https://x', 'Connected On': '14 Mar 2026' }]);
});

test('repeated header names are joined, blank rows dropped', () => {
  const objs = rowsToObjects(parseCSV('Job Titles,Job Titles,Job Titles\nPlanner,,Designer\n,,\n'));
  assert.deepEqual(objs, [{ 'Job Titles': 'Planner; Designer' }]);
});

test('readTable names the file when columns are missing', () => {
  assert.throws(() => readTable('x,y\n1,2', ['Date'], { file: 'Shares.csv' }), /Shares\.csv doesn't have the expected columns \(Date\)/);
});
