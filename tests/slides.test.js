import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, rich, heartsGrid, bigSize, renderSlide, renderDeck, SET_COLORS, ROLE_COLORS } from '../js/slides.js';
import { buildDeck, withDefaults } from '../js/deck.js';
import { loadSample, clone } from './helpers.js';

const { stats, answers } = loadSample();
const GOLD = '#e9c46a';

test('esc and rich escape HTML; stars highlight, newlines break', () => {
  assert.equal(esc(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(esc(null), '');
  assert.equal(rich('a *b* c\nd', 'X'), 'a <span style="X">b</span> c<br>d');
  assert.equal(rich('*<img src=x onerror=alert(1)>*', 'X'), '<span style="X">&lt;img src=x onerror=alert(1)&gt;</span>');
});

test('user copy and export text are escaped in every slide', () => {
  const a = clone(answers);
  const evil = '<script>alert(1)</script>';
  a.firstName = evil;
  a.copy = { cover: { tagline: evil }, reach: { aside: evil }, summary: { signoff: evil }, alterEgo: { skills: evil } };
  a.analytics.top[0].title = evil;
  const html = renderDeck(buildDeck(stats, withDefaults(a)), 2026).join('\n');
  assert.ok(!html.includes('<script'), 'no raw script tag');
  assert.ok(html.includes('&lt;script&gt;'));
});

test('eyebrows number only rendered slides', () => {
  const a = clone(answers);
  a.substack.articles = '';
  const html = renderDeck(buildDeck(stats, withDefaults(a)), 2026);
  assert.equal(html.length, 14);
  assert.match(html[1], /LINKEDIN 2026 WRAPPED · 02 \/ 14/);
  assert.match(html[13], /14 \/ 14/);
});

test('SVG ids are unique across the whole deck', () => {
  const html = renderDeck(buildDeck(stats, answers), 2026).join('\n');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids.length > 0);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dupes, []);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `missing #${m[1]}`);
});

test('Shrikhand never scales below 32px', () => {
  const html = renderDeck(buildDeck(stats, answers), 2026).join('\n');
  const styles = [...html.matchAll(/style="([^"]*Shrikhand[^"]*)"/g)].map(m => m[1]);
  assert.ok(styles.length > 20);
  for (const s of styles) {
    const size = (s.match(/font-size:([^;]+)/) || [])[1];
    assert.ok(size, s);
    if (/var\(--z\)/.test(size)) assert.match(size, /^max\(32px,/, s);
    else assert.ok(parseFloat(size) >= 32, s);
  }
});

test('multi-color sets never use gold', () => {
  assert.ok(!SET_COLORS.includes(GOLD));
  assert.ok(!ROLE_COLORS.includes(GOLD));
});

test('hearts grid', () => {
  assert.equal(heartsGrid(0, 0, 'p'), '');
  assert.equal(heartsGrid(81, 3, 'p'), '');
  const svg = heartsGrid(12, 5, 't-');
  assert.match(svg, /aria-label="12 hearts, 5 of them filled"/);
  const [filled, empty] = svg.split('<g fill="none"');
  assert.equal((filled.match(/<use /g) || []).length, 5);
  assert.equal((empty.match(/<use /g) || []).length, 7);
});

test('big numbers stay inside the column', () => {
  assert.equal(bigSize('7', 300), 300);
  assert.ok(bigSize('1,234,567', 300) < 200);
  assert.equal(bigSize('123,456,789,012,345', 300), 120);
});

test('each slide carries its decor limit and rebalance flag', () => {
  const deck = buildDeck(stats, answers);
  const cover = renderSlide(deck.included[0], { year: 2026, n: 1, total: 15 });
  assert.match(cover, /data-slide="cover" data-limit="\d+" data-rebalance="0"/);
  const posts = renderSlide(deck.included[1], { year: 2026, n: 2, total: 15 });
  assert.match(posts, /data-rebalance="1"/);
});
