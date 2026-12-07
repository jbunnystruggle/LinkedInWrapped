// Every computation rule in BUILD_SPEC.md. Pure functions: parsed export in, numbers out.

import { localParts } from './dates.js';
import { normUrl } from './export.js';

/* ---------- names ---------- */

/** First name from Profile.csv (`First Name`), trimmed to its first word. */
export const firstNameOf = profile => ((profile && profile.firstName) || '').trim().split(/\s+/)[0] || '';

/** The spec's possessive: always adds 's ("Alex's", "James's"). */
export const possessive = name => `${(name || '').trim()}'s`;

/* ---------- year and time zone ---------- */

export const yearOf = (date, tz) => localParts(date, tz).year;
export const inYear = (date, year, tz) => !!date && yearOf(date, tz) === year;

/** The most recent year with posts, or the current year. */
export function defaultYear(data, tz = 'UTC') {
  const years = (data.shares || []).map(s => yearOf(s.date, tz));
  return years.length ? Math.max(...years) : new Date().getFullYear();
}

/* ---------- posts (Shares.csv) ---------- */

/**
 * Post count, prior-year count, first post, weekday split, weekend count and peak posting hours.
 * Times are converted from UTC to `tz` before computing hours and weekdays.
 */
export function postStats(shares, { year, tz = 'UTC', windowHours = 3 } = {}) {
  const posts = [];
  let prior = 0;
  const weekdays = Array(7).fill(0);
  const hours = Array(24).fill(0);
  for (const s of shares || []) {
    const p = localParts(s.date, tz);
    if (p.year === year - 1) prior++;
    if (p.year !== year) continue;
    posts.push({ ...s, local: p });
    weekdays[p.weekday]++;
    hours[p.hour]++;
  }
  posts.sort((a, b) => a.date - b.date);
  const weekend = weekdays[5] + weekdays[6];
  let peak = null;
  if (posts.length) {
    for (let start = 0; start < 24; start++) {
      let count = 0;
      for (let k = 0; k < windowHours; k++) count += hours[(start + k) % 24];
      if (!peak || count > peak.count) peak = { start, len: windowHours, count };
    }
    peak.share = peak.count / posts.length;
  }
  return { count: posts.length, prior, posts, first: posts[0] || null, weekdays, weekend, hours, peak };
}

/* ---------- own posts and reactions ---------- */

export const REACTION_NAMES = {
  LIKE: 'Like', PRAISE: 'Celebrate', EMPATHY: 'Love', INTEREST: 'Insightful', ENTERTAINMENT: 'Funny', APPRECIATION: 'Support',
};
const titleCase = s => String(s || '').toLowerCase().replace(/(^|[\s_])\w/g, c => c.toUpperCase()).replace(/_/g, ' ');
export const reactionName = type => REACTION_NAMES[String(type || '').toUpperCase()] || titleCase(type);

/** Plural used in copy: "89 Celebrates", "12 Insightful reactions". */
export function reactionPlural(type, n) {
  const name = reactionName(type);
  if (n === 1) return ['Insightful', 'Funny'].includes(name) ? `${name} reaction` : name;
  return ['Insightful', 'Funny'].includes(name) ? `${name} reactions` : `${name}s`;
}

const POST_TOLERANCE_MS = 2000;
const COMMENT_TOLERANCE_MS = 120000;

/** Creation times of the user's own posts, from the IDs in their share links. */
export function ownPostTimes(shares) {
  return (shares || []).map(s => s.urn && s.urn.time).filter(t => t != null).sort((a, b) => a - b);
}

function nearSorted(sorted, t, tol) {
  let lo = 0, hi = sorted.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < t - tol) lo = mid + 1; else hi = mid; }
  return lo < sorted.length && sorted[lo] <= t + tol;
}

/**
 * A link points at one of the user's posts when its post ID was created within 2 seconds of one of theirs.
 * (A post's share ID and its activity ID differ, but both encode the same creation time.)
 */
export const isOwnPost = (urn, ownTimes) => !!urn && urn.time != null && nearSorted(ownTimes, urn.time, POST_TOLERANCE_MS);

/** True when a reaction's comment is the user's own: a comment of theirs on that post, made at the comment ID's time. */
export function isOwnComment(urn, comments) {
  if (!urn || urn.commentTime == null) return false;
  return (comments || []).some(c =>
    Math.abs(c.date.getTime() - urn.commentTime) <= COMMENT_TOLERANCE_MS &&
    c.urn && c.urn.time != null && urn.time != null && Math.abs(c.urn.time - urn.time) <= POST_TOLERANCE_MS);
}

/**
 * Reaction counts for the year, total and "for other people". A reaction for other people excludes
 * reactions on the user's own posts, unless the reaction is on another person's comment.
 */
export function reactionStats(reactions, shares, comments, { year, tz = 'UTC' } = {}) {
  const own = ownPostTimes(shares);
  const all = {}, others = {};
  let total = 0, forOthers = 0;
  for (const r of reactions || []) {
    if (!inYear(r.date, year, tz)) continue;
    total++;
    all[r.type] = (all[r.type] || 0) + 1;
    const onOwnPost = isOwnPost(r.urn, own);
    const onOthersComment = !!(r.urn && r.urn.commentId) && !isOwnComment(r.urn, comments);
    if (onOwnPost && !onOthersComment) continue;
    forOthers++;
    others[r.type] = (others[r.type] || 0) + 1;
  }
  const byCount = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([type, count]) => ({ type, name: reactionName(type), count }));
  const signature = byCount(others).find(x => x.type !== 'LIKE') || null;
  return { total, forOthers, all: byCount(all), others: byCount(others), signature };
}

/* ---------- comments ---------- */

export function commentStats(comments, { year, tz = 'UTC' } = {}) {
  const list = (comments || []).filter(c => inYear(c.date, year, tz));
  return { count: list.length, comments: list };
}

/* ---------- network (Connections.csv) ---------- */

/** Matched in this order; the first match wins. Shown in display order on the slide. */
export const BUCKETS = [
  { id: 'founder', one: 'founder or CEO', many: 'founders and CEOs', rx: /\b(co-?founder|founder|ceo|chief executive)\b/i },
  { id: 'recruiter', one: 'recruiter', many: 'recruiters', rx: /\b(recruit\w*|talent acquisition|talent partner|sourcer|sourcing|headhunter)\b/i },
  { id: 'leader', one: 'VP, director or department head', many: 'VPs, directors and department heads', rx: /\b(vp|svp|evp|avp|vice[- ]president|director|head of|head,|chief \w+ officer|cto|coo|cfo|cmo|cpo|cio)\b/i },
  { id: 'product', one: 'product person', many: 'product people', rx: /\bproduct\b|\bpm\b/i },
];
export const BUCKET_DISPLAY = ['founder', 'leader', 'product', 'recruiter'];

export function bucketOf(position) {
  const b = BUCKETS.find(x => x.rx.test(position || ''));
  return b ? b.id : null;
}

export function networkStats(connections, { year, tz = 'UTC' } = {}) {
  const list = (connections || []).filter(c => inYear(c.connectedOn, year, tz));
  const buckets = Object.fromEntries(BUCKETS.map(b => [b.id, 0]));
  for (const c of list) { const b = bucketOf(c.position); if (b) buckets[b]++; }
  return { count: list.length, buckets, total: (connections || []).length };
}

/* ---------- inbox (messages.csv) ---------- */

/** The export's owner is the profile that appears in the most conversations. */
export function detectMe(messages) {
  const convs = new Map();
  for (const m of messages || []) {
    for (const u of [m.sender, ...m.recipients]) {
      if (!u) continue;
      if (!convs.has(u)) convs.set(u, new Set());
      convs.get(u).add(m.conv);
    }
  }
  let best = '', n = -1;
  for (const [u, s] of convs) if (s.size > n) { best = u; n = s.size; }
  return best;
}

/**
 * Threads that someone else started during the year: the first message of the conversation was sent
 * by another person, in the year. Spam is skipped.
 */
export function inboxThreads(messages, connections, { year, tz = 'UTC', me } = {}) {
  me = normUrl(me) || detectMe(messages);
  const positions = new Map((connections || []).map(c => [normUrl(c.url), c.position]));
  const byConv = new Map();
  for (const m of messages || []) {
    if (m.folder === 'SPAM') continue;
    if (!byConv.has(m.conv)) byConv.set(m.conv, []);
    byConv.get(m.conv).push(m);
  }
  const threads = [];
  for (const [conv, list] of byConv) {
    list.sort((a, b) => a.date - b.date);
    const first = list[0];
    if (!first.sender || first.sender === me) continue;
    if (!inYear(first.date, year, tz)) continue;
    threads.push({
      conv,
      date: first.date,
      from: first.from,
      sender: first.sender,
      position: positions.get(first.sender) || '',
      title: first.title,
      subject: first.subject,
      text: first.content,
      count: list.length,
      replied: list.some(m => m.sender === me),
    });
  }
  return { me, threads: threads.sort((a, b) => a.date - b.date) };
}

/* ---------- alter ego (Ad_Targeting.csv, Inferences_about_you.csv) ---------- */

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '');

export function alterEgo(ad, inferences) {
  ad = ad || {};
  const first = k => (ad[k] || [])[0] || '';
  const inf = (inferences || []).find(x => /gender/i.test(x.type));
  const gender = cap(first('Member Gender') || (inf ? inf.value : ''));
  const age = first('Member Age').replace(/^(\d+)\s*-\s*(\d+)$/, '$1 to $2');
  return {
    gender,
    age,
    gradYear: first('Graduation Year'),
    experience: first('Years of Experience'),
    skills: ad['Member Skills'] || [],
    interests: ad['Member Interests'] || [],
    traits: ad['Member Traits'] || [],
    segments: [...new Set([...(ad['High Value Audience Segments'] || []), ...(ad['Standard Audience Segments'] || [])])],
  };
}

/* ---------- labels and ratings ---------- */

/** Labels: boolean inferences set to true. */
export function labelsOf(inferences) {
  return (inferences || []).filter(x => /^(true|yes)$/i.test((x.value || '').trim())).map(x => x.type);
}

export const KNOWLEDGE_CATEGORIES = ['Role and scope', 'Tenure and experience', 'Content and output', 'Education and credentials', 'Validation and influence'];

/**
 * Ratings: the highest knowledge score (1–4 per category), the topics that reached it with the categories
 * it came from, and LinkedIn's high topic matches.
 */
export function ratingsOf(credibility, topical) {
  const rows = (credibility || []).filter(r => r.scoreType === 'Knowledge' && KNOWLEDGE_CATEGORIES.includes(r.category) && r.value != null && !Number.isNaN(r.value));
  let max = null;
  for (const r of rows) if (max == null || r.value > max) max = r.value;
  const topics = new Map();
  for (const r of rows) {
    if (r.value !== max || !r.topic) continue;
    if (!topics.has(r.topic)) topics.set(r.topic, []);
    topics.get(r.topic).push(r.category);
  }
  const top = [...topics].map(([topic, categories]) => ({ topic, categories }));
  const named = new Set(top.map(t => t.topic));
  const knowledge = (topical || []).filter(t => /knowledge/i.test(t.scoreType));
  const matches = knowledge.filter(t => /high match/i.test(t.value) && !named.has(t.topic)).map(t => t.topic);
  return {
    max,
    outOf: 4,
    topics: top,
    categories: [...new Set(top.flatMap(t => t.categories))],
    matches,
  };
}

/* ---------- topics ---------- */

const kwRegex = kw => {
  const k = kw.trim().replace(/^#/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(^|[^\\p{L}\\p{N}])#?${k}(?=$|[^\\p{L}\\p{N}])`, 'iu');
};

/**
 * Assigns each post to the first topic (in list order) with a matching keyword.
 * A topic with a typed `count` uses that number and is marked approximate (hand-sorted).
 */
export function assignTopics(posts, topics) {
  const rules = (topics || []).map(t => ({ ...t, rx: (t.keywords || []).filter(k => k.trim()).map(kwRegex) }));
  const counts = rules.map(() => 0);
  const examples = rules.map(() => []);
  let unassigned = 0;
  for (const p of posts || []) {
    const i = rules.findIndex(r => r.rx.some(rx => rx.test(p.text || '')));
    if (i < 0) { unassigned++; continue; }
    counts[i]++;
    if (examples[i].length < 3) examples[i].push(p);
  }
  return {
    topics: rules.map((r, i) => {
      const manual = r.count !== undefined && r.count !== null && r.count !== '';
      return { name: r.name, keywords: r.keywords || [], count: manual ? +r.count : counts[i], matched: counts[i], approx: manual, examples: examples[i] };
    }),
    unassigned,
  };
}

/** The top `n` named topics by count, largest first; ties keep list order. */
export function topTopics(assigned, n = 5) {
  return assigned.topics
    .map((t, i) => ({ ...t, i }))
    .filter(t => t.name && t.name.trim() && t.count > 0)
    .sort((a, b) => b.count - a.count || a.i - b.i)
    .slice(0, n);
}

/** The topic the first post of the year belongs to, if any. */
export function topicOfPost(post, topics) {
  if (!post) return null;
  const a = assignTopics([post], topics);
  const t = a.topics.find(x => x.matched > 0);
  return t ? t.name : null;
}

/* ---------- everything ---------- */

export function computeStats(data, { year, tz = 'UTC' }) {
  const posts = postStats(data.shares, { year, tz });
  return {
    year,
    tz,
    firstName: firstNameOf(data.profile),
    has: {
      profile: !!data.profile,
      shares: !!(data.shares && data.shares.length),
      comments: !!(data.comments && data.comments.length),
      reactions: !!(data.reactions && data.reactions.length),
      connections: !!(data.connections && data.connections.length),
      messages: !!(data.messages && data.messages.length),
      adTargeting: !!data.adTargeting,
      inferences: !!data.inferences,
      credibility: !!data.credibility,
      topical: !!data.topical,
    },
    posts,
    comments: commentStats(data.comments, { year, tz }),
    reactions: reactionStats(data.reactions, data.shares, data.comments, { year, tz }),
    network: networkStats(data.connections, { year, tz }),
    inbox: inboxThreads(data.messages, data.connections, { year, tz }),
    alter: alterEgo(data.adTargeting, data.inferences),
    labels: labelsOf(data.inferences),
    ratings: ratingsOf(data.credibility, data.topical),
  };
}
