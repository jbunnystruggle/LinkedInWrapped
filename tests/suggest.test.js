import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposeTopics, flagThread, pushbackScore, proposePushback, commentKey } from '../js/suggest.js';

test('proposeTopics clusters posts by shared terms', () => {
  const posts = [
    'Gardening tips for small balconies', 'My gardening year in tomatoes', 'Gardening with kids',
    'Sourdough starter update', 'Sourdough loaf number nine', 'A podcast I liked',
  ].map(text => ({ text }));
  const t = proposeTopics(posts);
  assert.equal(t[0].name, 'Gardening');
  assert.ok(t.some(x => x.keywords.includes('sourdough')));
  assert.ok(!t.some(x => x.keywords.includes('the') || x.keywords.includes('with')));
  assert.deepEqual(proposeTopics([]), []);
});

test('flagThread suggests role messages and excludes pitches', () => {
  assert.deepEqual(flagThread({ text: 'Hi! I\'m recruiting for a Senior Designer role on behalf of my client.' }),
    { role: true, pitch: false, suggested: true, kind: 'recruiter' });
  assert.deepEqual(flagThread({ text: 'We are hiring a design lead and your background stood out.', position: 'Co-founder' }),
    { role: true, pitch: false, suggested: true, kind: 'hm' });
  assert.equal(flagThread({ text: 'Join our job-search bootcamp cohort, enroll today!' }).suggested, false);
  assert.equal(flagThread({ text: 'Lunch next week?' }).suggested, false);
});

test('pushback scoring and suggestions', () => {
  assert.equal(pushbackScore('Great post!'), 0);
  assert.equal(pushbackScore('Great post, but long.'), 1);
  assert.ok(pushbackScore('I respectfully disagree. The risk is accountability.') >= 6);
  const d = i => new Date(Date.UTC(2026, 0, i));
  const list = proposePushback([
    { date: d(1), message: 'Love it' },
    { date: d(2), message: 'I disagree, but fair.' },
    { date: d(3), message: 'Counterpoint: this is hype.' },
    { date: d(4), message: 'However it depends.' },
  ]);
  assert.deepEqual(list.map(c => c.message), ['Counterpoint: this is hype.', 'I disagree, but fair.']);
  assert.deepEqual(list.map(c => c.suggested), [true, true]);
  assert.equal(commentKey({ date: d(2), urn: { id: '99' } }), `${d(2).getTime()}|99`);
});
