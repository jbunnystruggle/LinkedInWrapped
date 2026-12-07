import { test } from 'node:test';
import assert from 'node:assert/strict';
import { num, fmt, joinList, withDefaults, defaultAnswers, buildDeck, deskIssues, rangeIssues, statOptions, derive, SLIDES, FIELDS } from '../js/deck.js';
import { loadSample, clone } from './helpers.js';

const { stats, answers } = loadSample();

test('number helpers', () => {
  assert.equal(num('1,234'), 1234);
  assert.equal(num(' 12% '), 12);
  assert.equal(num('+5'), 5);
  assert.equal(num(''), null);
  assert.equal(num('n/a'), null);
  assert.equal(num(0), 0);
  assert.equal(fmt(21350), '21,350');
  assert.equal(joinList(['a']), 'a');
  assert.equal(joinList(['a', 'b', 'c']), 'a, b and c');
});

test('withDefaults fills missing sections and keeps saved values', () => {
  const a = withDefaults({ job: { applied: '5' }, copy: { cover: { tagline: 'x' } } });
  assert.equal(a.job.applied, '5');
  assert.equal(a.job.interviewed, '');
  assert.deepEqual(a.desk, defaultAnswers().desk);
  assert.equal(a.copy.cover.tagline, 'x');
});

test('the sample builds all 15 slides, numbered 1 to 15', () => {
  const deck = buildDeck(stats, answers);
  assert.deepEqual(deck.slides.filter(s => !s.include).map(s => [s.id, s.missing]), []);
  assert.deepEqual(deck.included.map(s => s.id), SLIDES.map(s => s.id));
  assert.deepEqual(deck.included.map(s => s.n), Array.from({ length: 15 }, (_, i) => i + 1));
  assert.ok(deck.included.every(s => s.total === 15));
});

test('slides with missing inputs are skipped and the total counts only rendered slides', () => {
  const a = clone(answers);
  a.substack.articles = '';
  a.job.applied = '';
  const deck = buildDeck(stats, withDefaults(a));
  const skipped = deck.slides.filter(s => !s.include);
  assert.deepEqual(skipped.map(s => s.id), ['jobSearch', 'substack']);
  assert.match(skipped[1].missing[0], /Substack/);
  assert.equal(deck.included.length, 13);
  assert.ok(deck.included.every(s => s.total === 13));
  assert.equal(deck.included.at(-1).id, 'summary');
  assert.equal(deck.included.at(-1).n, 13);
  assert.equal(deck.slides.find(s => s.id === 'jobSearch').n, undefined);
});

test('with only the export, the slides that need answers are skipped', () => {
  const deck = buildDeck(stats, withDefaults({}));
  const skipped = deck.slides.filter(s => !s.include).map(s => s.id);
  for (const id of ['topics', 'topPosts', 'topPost', 'reach', 'desk', 'range', 'jobSearch', 'substack', 'summary']) assert.ok(skipped.includes(id), id);
  for (const id of ['cover', 'posts', 'network']) assert.ok(!skipped.includes(id), id);
  deck.included.forEach((s, i) => { assert.equal(s.n, i + 1); assert.equal(s.total, deck.included.length); });
});

test('the summary needs at least two stats', () => {
  const a = withDefaults({ firstName: 'Sam' });
  const deck = buildDeck(stats, a);
  assert.match(deck.slides.find(s => s.id === 'summary').missing[0], /two stats/);
  a.analytics.reached = '1,000';
  assert.equal(buildDeck(stats, a).slides.find(s => s.id === 'summary').include, true);
});

test('user copy edits win, but only for the slide\'s own fields', () => {
  const a = clone(answers);
  a.copy = { cover: { tagline: 'Hi *there*', name: 'Someone Else', subtitle: 42 }, network: { callout: 'friends made.' } };
  const deck = buildDeck(stats, withDefaults(a));
  const cover = deck.slides.find(s => s.id === 'cover').copy;
  assert.equal(cover.tagline, 'Hi *there*');
  assert.equal(cover.name, 'Alex');
  assert.equal(cover.subtitle, 'A year of LinkedIn, by the numbers.');
  assert.equal(deck.slides.find(s => s.id === 'network').copy.callout, 'friends made.');
  for (const s of SLIDES) assert.ok(Array.isArray(FIELDS[s.id]), s.id);
});

test('default copy comes from the data', () => {
  const deck = buildDeck(stats, answers);
  const c = id => deck.slides.find(s => s.id === id).copy;
  const { count, prior } = stats.posts;
  assert.equal(c('posts').compare, count < prior ? `Down from ${prior} in 2025.` : count > prior ? `Up from ${prior} in 2025.` : 'Same as 2025.');
  assert.match(c('topics').intro, /^First post: \w+ \d+/);
  assert.match(c('topics').rhythm, /Eastern\.$/);
  assert.equal(c('topPost').nextDay, 'The next day: *+34 followers*, more than any other day.');
  assert.equal(c('reach').sentence, 'saw my posts. 64% were outside my network.');
  assert.equal(c('reach').followers, '2,140 followers, +33% since 2025.');
  assert.equal(c('jobSearch').interviewsLine, '17 interviews total. 3 final rounds, including a take-home exercise.');
  assert.equal(c('jobSearch').walkedLine, 'Walked away from 1 role.');
  assert.equal(c('summary').label, "Alex's 2026");
  assert.equal(c('summary').signoff, 'See you in 2027.');
  assert.equal(c('summary').topTopic, deck.derived.top[0].name);
});

test('stat options are the only evidence a desk object or role can cite', () => {
  const d = derive(stats, answers);
  const opts = statOptions(stats, answers, d);
  const ids = opts.map(o => o.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['posts.count', 'posts.peak', 'comments.count', 'network.count', 'analytics.reached', 'job.interviews', 'substack.articles']) assert.ok(ids.includes(id), id);
  assert.ok(opts.every(o => o.text && o.source && o.value !== '' && o.value != null));
});

const OPTS = [
  { id: 'a', source: 'shares' }, { id: 'b', source: 'comments' }, { id: 'c', source: 'reactions' },
  { id: 'd', source: 'shares' }, { id: 'e', source: 'messages' },
];
const obj = (object, stat = '', fact = '', because = '') => ({ object, stat, fact, because });

test('desk: 3 to 5 objects, a time, and each object its own evidence', () => {
  const ok = { time: '9 AM', objects: [obj('Mug', 'a'), obj('Notebook', 'b'), obj('Cat', '', 'I have a cat')] };
  assert.deepEqual(deskIssues(ok, OPTS), []);
  const msgs = desk => deskIssues(desk, OPTS).map(x => x.msg).join(' | ');
  assert.match(msgs({ ...ok, objects: ok.objects.slice(0, 2) }), /at least 3/);
  assert.match(msgs({ ...ok, objects: [...ok.objects, obj('A', 'c'), obj('B', 'd'), obj('C', 'e')] }), /5 objects at most/);
  assert.match(msgs({ ...ok, time: ' ' }), /time/);
  assert.match(msgs({ ...ok, objects: [obj('Mug', 'a'), obj('Pen', 'a'), obj('Cat', '', 'fact')] }), /same stat/);
  assert.match(msgs({ ...ok, objects: [obj('Mug', 'a', '', 'Busy'), obj('Pen', 'b', '', 'busy'), obj('Cat', '', 'fact')] }), /Same reason/);
  assert.match(msgs({ ...ok, objects: [obj('Mug', 'zzz'), obj('Pen', 'b'), obj('Cat', '', 'fact')] }), /No evidence/);
  assert.match(msgs({ ...ok, objects: [obj('', 'a'), obj('Pen', 'b'), obj('Cat', '', 'fact')] }), /Name this object/);
});

test('range: four named roles, different stats, three or more sources', () => {
  const role = (name, stat) => ({ name, stat });
  const ok = { roles: [role('The Writer', 'a'), role('The Critic', 'b'), role('The Fan', 'c'), role('The Talker', 'e')] };
  assert.deepEqual(rangeIssues(ok, OPTS), []);
  const msgs = r => rangeIssues(r, OPTS).map(x => x.msg).join(' | ');
  assert.match(msgs({ roles: [role('A', 'a'), role('B', 'a'), role('C', 'b'), role('D', 'c')] }), /different stat/);
  assert.match(msgs({ roles: [role('A', 'a'), role('B', 'd'), role('C', 'b'), role('D', 'b')] }), /three different data sources \(now 2\)/);
  assert.match(msgs({ roles: [role('', 'a'), role('B', 'b'), role('C', 'c'), role('D', 'e')] }), /Name this role/);
  assert.match(msgs({ roles: [role('A', 'a'), role('B', 'b'), role('C', 'c')] }), /exactly four/);
  assert.match(msgs({ roles: [role('A', 'a'), role('B', 'b'), role('C', 'c'), role('D', '')] }), /Tie this role/);
});

test('the desk and range slides are skipped until their checks pass', () => {
  const a = clone(answers);
  a.range.roles[1].stat = a.range.roles[0].stat;
  a.desk.objects = a.desk.objects.slice(0, 2);
  const deck = buildDeck(stats, withDefaults(a));
  assert.equal(deck.slides.find(s => s.id === 'range').include, false);
  assert.equal(deck.slides.find(s => s.id === 'desk').include, false);
  assert.deepEqual(deck.slides.find(s => s.id === 'summary').data.roles, []);
});

test('inbox choices override the suggestions', () => {
  const d0 = derive(stats, answers);
  const first = d0.inbox.find(t => t.include);
  const a = clone(answers);
  a.inbox = { [first.conv]: { include: false, kind: 'recruiter' } };
  const d1 = derive(stats, withDefaults(a));
  assert.equal(d1.inboxCount, d0.inboxCount - 1);
  const anyComment = d0.pushbackAll.find(c => c.score < 2);
  a.pushback = { [`${anyComment.date.getTime()}|${(anyComment.urn && anyComment.urn.id) || ''}`]: true };
  assert.deepEqual(derive(stats, withDefaults(a)).pushback, { count: 1, approx: false });
  assert.ok(d0.pushbackCandidates.every(c => c.score >= 2));
  a.pushbackCount = '7';
  assert.deepEqual(derive(stats, withDefaults(a)).pushback, { count: 7, approx: true });
});
