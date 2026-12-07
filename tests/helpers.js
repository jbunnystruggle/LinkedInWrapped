// Shared test helpers. All values are synthetic.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseExport, mergeExports, parseUrn } from '../js/export.js';
import { computeStats } from '../js/stats.js';
import { withDefaults } from '../js/deck.js';

export const root = fileURLToPath(new URL('..', import.meta.url));

/** A LinkedIn-style ID that encodes `iso` as its creation time. */
export const idAt = (iso, low = 4321) => ((BigInt(Date.parse(iso)) << 22n) | BigInt(low)).toString();
export const shareLink = id => `https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A${id}`;
export const activityLink = id => `https://www.linkedin.com/feed/update/urn:li:activity:${id}`;
export const commentLink = (postId, commentId) =>
  `https://www.linkedin.com/feed/update/urn:li:activity:${postId}?commentUrn=urn%3Ali%3Acomment%3A%28activity%3A${postId}%2C${commentId}%29`;

export const share = (iso, text = '') => {
  const link = shareLink(idAt(iso));
  return { date: new Date(iso), link, text, urn: parseUrn(link) };
};

/** The committed synthetic sample, parsed, with its answers. */
export function loadSample() {
  const man = JSON.parse(readFileSync(`${root}sample/manifest.json`, 'utf8'));
  const files = man.files.map(f => ({ path: `${man.name}/${f}`, text: readFileSync(`${root}sample/${f}`, 'utf8') }));
  const data = mergeExports([parseExport({ name: man.name, files })]);
  const answers = withDefaults(JSON.parse(readFileSync(`${root}sample/answers.json`, 'utf8')));
  const stats = computeStats(data, { year: answers.year, tz: answers.tz });
  return { data, answers, stats };
}

export const clone = o => JSON.parse(JSON.stringify(o));
