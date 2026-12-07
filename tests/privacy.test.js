// The app must not send anything anywhere: no third-party requests, and a policy that blocks them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { root } from './helpers.js';

const html = readFileSync(`${root}index.html`, 'utf8');

test('the page policy only allows the app\'s own files', () => {
  const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1];
  assert.ok(csp, 'CSP meta tag present');
  for (const d of ["default-src 'self'", "script-src 'self'", "connect-src 'self' data: blob:", "font-src 'self' data:", "form-action 'none'", "base-uri 'self'"]) assert.ok(csp.includes(d), d);
  assert.ok(!/https?:/.test(csp));
});

test('no script, style or font loads from another site', () => {
  assert.ok(!/<(script|link|img)[^>]+(src|href)="https?:/i.test(html));
  const css = readdirSync(`${root}css`).map(f => readFileSync(`${root}css/${f}`, 'utf8')).join('\n');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css));
  assert.ok(!/@import/i.test(css));
});

test('app code only fetches its own sample files', () => {
  for (const f of readdirSync(`${root}js`).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(`${root}js/${f}`, 'utf8');
    assert.ok(!/https?:\/\/(?!www\.linkedin\.com\/)/.test(src.replace(/github\.com\/jbunnystruggle\/LinkedInWrapped/g, '')), `${f} has an outside URL`);
    for (const m of src.matchAll(/fetch\(([^)]*)\)/g)) assert.match(m[1], /^[`'"]sample\//, `${f}: ${m[0]}`);
    assert.ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource/.test(src), f);
  }
});
