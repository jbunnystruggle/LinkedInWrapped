// The deck model: the user's answers, the stats they can cite, validation, default copy, and which slides render.
// Pure functions. Every number on a slide comes from computed stats or the user's own answers.

import { possessive, assignTopics, topTopics, topicOfPost, reactionPlural, BUCKETS, BUCKET_DISPLAY } from './stats.js';
import { localParts, monthDay, windowLabel, zoneName, MONTH_NAMES } from './dates.js';
import { flagThread, proposePushback, commentKey } from './suggest.js';

/* ---------- helpers ---------- */

export const num = v => {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/[,\s%+]/g, '');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
export const fmt = n => (n == null ? '' : Number(n).toLocaleString('en-US'));
const plural = (n, one, many) => (n === 1 ? one : many);
const lowerFirst = s => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
export const joinList = items => {
  const a = items.filter(Boolean);
  if (a.length <= 1) return a.join('');
  return `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
};

/* ---------- answers ---------- */

export function defaultAnswers() {
  return {
    firstName: '',
    year: null,
    tz: '',
    analytics: {
      top: [{ post: '', title: '', impressions: '', engagements: '' }, { post: '', title: '', impressions: '' }, { post: '', title: '', impressions: '' }],
      nextDayFollowers: '', bestDay: false, reached: '', outsidePct: '', followers: '', followersPrior: '', growthPct: '',
    },
    job: { applied: '', interviewed: '', interviews: '', finals: '', walkedAway: '', detail: '' },
    shipped: [],
    substack: { articles: '', month: '', monthArticles: '', monthViews: '', top: [{ title: '', views: '' }, { title: '', views: '' }, { title: '', views: '' }], topics: '', url: '' },
    topics: null,
    inbox: {},
    pushback: null,
    pushbackCount: '',
    desk: { time: '', place: 'Desk', objects: [] },
    range: { roles: [0, 1, 2, 3].map(() => ({ name: '', stat: '' })) },
    alter: { skills: [], interests: [], also: [] },
    labels: null,
    ratings: { topics: null, nameCategory: false, matches: null },
    copy: {},
  };
}

/** Fills any keys missing from saved answers (older saves, partial imports). */
export function withDefaults(saved) {
  const d = defaultAnswers();
  const a = { ...d, ...(saved || {}) };
  for (const k of ['analytics', 'job', 'substack', 'desk', 'range', 'alter', 'ratings']) a[k] = { ...d[k], ...((saved || {})[k] || {}) };
  a.copy = { ...((saved || {}).copy || {}) };
  return a;
}

/* ---------- derived state from stats + answers ---------- */

/** Everything the deck needs that combines stats with the user's choices. */
export function derive(stats, answers) {
  const topics = answers.topics || [];
  const assigned = assignTopics(stats.posts.posts, topics);
  const top = topTopics(assigned, 5);

  const inbox = stats.inbox.threads.map(t => {
    const flag = flagThread(t);
    const saved = answers.inbox[t.conv];
    return { ...t, flag, include: saved ? !!saved.include : flag.suggested, kind: saved ? saved.kind : flag.kind };
  });
  const confirmed = inbox.filter(t => t.include);
  const recruiters = confirmed.filter(t => t.kind === 'recruiter').length;

  const allComments = proposePushback(stats.comments.comments, { show: 0 });
  const candidates = allComments.filter(c => c.score >= 2);
  const pushbackChosen = allComments.filter(c => (answers.pushback ? !!answers.pushback[commentKey(c)] : c.suggested));
  const manualPush = num(answers.pushbackCount);
  const pushback = manualPush != null ? { count: manualPush, approx: true } : { count: pushbackChosen.length, approx: false };

  return {
    assigned, top, inbox, inboxCount: confirmed.length, recruiters, hm: confirmed.length - recruiters,
    pushbackCandidates: candidates, pushbackAll: allComments, pushback,
  };
}

/* ---------- stats a desk object or range role can cite ---------- */

export const SOURCES = { shares: 'Posts', comments: 'Comments', reactions: 'Reactions', connections: 'Connections', messages: 'Messages', analytics: 'Analytics', answers: 'Your answers', substack: 'Substack' };

export function statOptions(stats, answers, d) {
  const o = [];
  const add = (id, text, source, value) => { if (value !== null && value !== undefined && value !== '' && !(typeof value === 'number' && Number.isNaN(value))) o.push({ id, text, source, value }); };
  const { posts } = stats;
  if (posts.count) {
    add('posts.count', `${fmt(posts.count)} ${plural(posts.count, 'post', 'posts')}`, 'shares', posts.count);
    if (posts.peak) add('posts.peak', `posts mostly ${windowLabel(posts.peak.start, posts.peak.len)}`, 'shares', posts.peak.count);
    add('posts.weekend', posts.weekend ? `${posts.weekend} weekend ${plural(posts.weekend, 'post', 'posts')}` : 'zero weekend posts', 'shares', posts.weekend);
  }
  for (const t of d.top) add(`topic:${t.name}`, `${t.approx ? '~' : ''}${fmt(t.count)} ${plural(t.count, 'post', 'posts')} on ${lowerFirst(t.name)}`, 'shares', t.count);
  if (stats.comments.count) add('comments.count', `${fmt(stats.comments.count)} comments`, 'comments', stats.comments.count);
  if (d.pushback.count) add('pushback', `${d.pushback.approx ? 'about ' : ''}${fmt(d.pushback.count)} ${plural(d.pushback.count, 'comment', 'comments')} pushing back`, 'comments', d.pushback.count);
  for (const r of stats.reactions.others) add(`react:${r.type}`, `${fmt(r.count)} ${reactionPlural(r.type, r.count)} for other people`, 'reactions', r.count);
  if (stats.network.count) {
    add('network.count', `${fmt(stats.network.count)} new ${plural(stats.network.count, 'connection', 'connections')}`, 'connections', stats.network.count);
    for (const b of BUCKETS) {
      const n = stats.network.buckets[b.id];
      if (n) add(`network:${b.id}`, `${fmt(n)} ${plural(n, b.one, b.many)} among new connections`, 'connections', n);
    }
  }
  if (d.inboxCount) add('inbox.count', `${fmt(d.inboxCount)} ${plural(d.inboxCount, 'message', 'messages')} about roles`, 'messages', d.inboxCount);
  const a = answers.analytics;
  const reached = num(a.reached);
  if (reached) add('analytics.reached', `${fmt(reached)} people reached`, 'analytics', reached);
  const imp1 = num(a.top[0].impressions);
  if (imp1) add('analytics.top', `${fmt(imp1)} impressions on my #1 post`, 'analytics', imp1);
  const followers = num(a.followers);
  if (followers) add('analytics.followers', `${fmt(followers)} followers`, 'analytics', followers);
  const j = answers.job;
  const interviews = num(j.interviews);
  if (interviews) add('job.interviews', `${fmt(interviews)} ${plural(interviews, 'interview', 'interviews')}`, 'answers', interviews);
  const applied = num(j.applied);
  if (applied) add('job.applied', `${fmt(applied)} ${plural(applied, 'company', 'companies')} applied to`, 'answers', applied);
  const shipped = (answers.shipped || []).filter(s => s.trim()).length;
  if (shipped) add('shipped', `${shipped} ${plural(shipped, 'thing', 'things')} shipped`, 'answers', shipped);
  const articles = num(answers.substack.articles);
  if (articles) add('substack.articles', `${fmt(articles)} Substack ${plural(articles, 'article', 'articles')}`, 'substack', articles);
  return o;
}

/** Suggested range candidates: top topics, launches, pushback comments, the signature reaction. */
export function rangeSuggestions(options, stats) {
  const ids = [];
  const topics = options.filter(o => o.id.startsWith('topic:'));
  if (topics[0]) ids.push(topics[0].id);
  if (options.find(o => o.id === 'shipped')) ids.push('shipped');
  if (options.find(o => o.id === 'pushback')) ids.push('pushback');
  if (stats.reactions.signature) ids.push(`react:${stats.reactions.signature.type}`);
  for (const t of topics.slice(1)) if (ids.length < 6) ids.push(t.id);
  return ids.filter(id => options.some(o => o.id === id));
}

/* ---------- validation ---------- */

/** Desk: 3–5 objects; each cites its own stat or a stated fact. One shared reason for the scene is rejected. */
export function deskIssues(desk, options) {
  const issues = [];
  const objs = (desk && desk.objects) || [];
  if (objs.length < 3) issues.push({ i: -1, msg: 'Add at least 3 objects.' });
  if (objs.length > 5) issues.push({ i: -1, msg: 'Use 5 objects at most.' });
  if (!(desk && String(desk.time || '').trim())) issues.push({ i: -1, msg: 'Pick a time for the desk scene.' });
  const seenStat = new Map(), seenWhy = new Map();
  objs.forEach((o, i) => {
    if (!String(o.object || '').trim()) issues.push({ i, msg: 'Name this object.' });
    const stat = o.stat && options.find(x => x.id === o.stat);
    if (!stat && !String(o.fact || '').trim()) issues.push({ i, msg: 'No evidence: attach a stat or a stated fact.' });
    if (o.stat) { if (seenStat.has(o.stat)) issues.push({ i, msg: 'Uses the same stat as another object. Give each object its own reason.' }); seenStat.set(o.stat, i); }
    const why = String(o.because || '').trim().toLowerCase();
    if (why) { if (seenWhy.has(why)) issues.push({ i, msg: 'Same reason as another object. Give each object its own reason.' }); seenWhy.set(why, i); }
  });
  return issues;
}

/** Range: four named roles, each tied to a different stat, drawing on at least three data sources. */
export function rangeIssues(range, options) {
  const issues = [];
  const roles = (range && range.roles) || [];
  const stats = roles.map(r => options.find(o => o.id === r.stat));
  roles.forEach((r, i) => {
    if (!String(r.name || '').trim()) issues.push({ i, msg: 'Name this role.' });
    if (!stats[i]) issues.push({ i, msg: 'Tie this role to a stat.' });
  });
  const ids = roles.map(r => r.stat).filter(Boolean);
  if (new Set(ids).size !== ids.length) issues.push({ i: -1, msg: 'Each role needs a different stat.' });
  const sources = new Set(stats.filter(Boolean).map(s => s.source));
  if (roles.length !== 4) issues.push({ i: -1, msg: 'The Range slide has exactly four roles.' });
  if (sources.size < 3) issues.push({ i: -1, msg: `Use at least three different data sources (now ${sources.size}).` });
  return issues;
}

/* ---------- slides ---------- */

export const SLIDES = [
  { id: 'cover', title: 'Cover' },
  { id: 'posts', title: 'My Posts' },
  { id: 'topics', title: 'My Topics' },
  { id: 'topPosts', title: 'My Top Posts' },
  { id: 'topPost', title: 'My #1 Post' },
  { id: 'reach', title: 'My Reach' },
  { id: 'desk', title: 'My Desk' },
  { id: 'range', title: 'My Range' },
  { id: 'network', title: 'My Network' },
  { id: 'inbox', title: 'My Inbox' },
  { id: 'jobSearch', title: 'My Job Search' },
  { id: 'alterEgo', title: 'According to LinkedIn I\'m' },
  { id: 'labels', title: 'My Labels & Ratings' },
  { id: 'substack', title: 'My Substack' },
  { id: 'summary', title: 'Summary' },
];

/**
 * Copy fields per slide: [key, label, kind]. kind: line (one line), text (may wrap; Enter makes a line break),
 * list (one item per line). In any field, *stars* highlight a phrase.
 */
export const FIELDS = {
  cover: [['subtitle', 'Subtitle', 'text'], ['tagline', 'Tagline', 'text']],
  posts: [['compare', 'Comparison', 'text'], ['punchline', 'Punchline', 'text'], ['listIntro', 'List lead-in', 'line'], ['list', 'What you shipped (one per line)', 'list']],
  topics: [['intro', 'First post and lead-in', 'text'], ['rhythm', 'Posting rhythm', 'text'], ['weekend', 'Weekend callout', 'line'], ['weekendLine', 'Weekend line', 'text']],
  topPosts: [['teaser', 'Teaser', 'text'], ['t3title', '#3 title', 'text'], ['t3line', '#3 reaction', 'text'], ['t2title', '#2 title', 'text'], ['t2line', '#2 reaction', 'text']],
  topPost: [['quote', 'Post title', 'text'], ['date', 'Date', 'line'], ['nextDay', 'Next day', 'text'], ['punchline', 'Punchline', 'text']],
  reach: [['callout', 'Word under the number', 'line'], ['sentence', 'Sentence', 'text'], ['aside', 'Punchline (inline)', 'line'], ['followers', 'Followers line', 'text']],
  desk: [['time', 'Time', 'line'], ['place', 'Place', 'line'], ['o0', 'Object 1', 'line'], ['o0line', 'Object 1 line', 'text'], ['o1', 'Object 2', 'line'], ['o1line', 'Object 2 line', 'text'],
    ['o2', 'Object 3', 'line'], ['o2line', 'Object 3 line', 'text'], ['o3', 'Object 4', 'line'], ['o3line', 'Object 4 line', 'text'], ['o4', 'Object 5', 'line'], ['o4line', 'Object 5 line', 'text']],
  range: [['r0', 'Role 1', 'line'], ['r0line', 'Role 1 line', 'text'], ['r1', 'Role 2', 'line'], ['r1line', 'Role 2 line', 'text'],
    ['r2', 'Role 3', 'line'], ['r2line', 'Role 3 line', 'text'], ['r3', 'Role 4', 'line'], ['r3line', 'Role 4 line', 'text'], ['closing', 'Closing line', 'text']],
  network: [['callout', 'Callout', 'text']],
  inbox: [['callout', 'Callout', 'text'], ['rangeLine', 'The range:', 'text'], ['punchline', 'Punchline', 'text']],
  jobSearch: [['sentence', 'Sentence', 'text'], ['interviewsLine', 'Interviews line', 'text'], ['walkedLine', 'Walked-away line', 'text'], ['closing', 'Closing line', 'text']],
  alterEgo: [['label', 'Label', 'line'], ['big', 'Big value (one part per line)', 'text'], ['skills', 'Skills', 'text'], ['interests', 'Interests', 'text'], ['also', 'Also', 'text'], ['facts', 'Fact line', 'text'], ['punchline', 'Punchline', 'text']],
  labels: [['chips', 'Labels (one per line)', 'list'], ['labelsPunch', 'Labels punchline', 'text'], ['leadIn', 'Lead-in', 'line'], ['topicsLine', 'Topics line', 'text'], ['matchesLine', 'High matches line', 'text'], ['ratingsPunch', 'Ratings punchline', 'text']],
  substack: [['callout', 'Word under the number', 'line'], ['monthLine', 'Most-read month', 'text'], ['top', 'Top articles (Title — N views, one per line)', 'list'], ['topics', 'Topics', 'text'], ['ask', 'Ask', 'text'], ['url', 'Publication URL', 'line']],
  summary: [['label', 'Label', 'line'], ['topPost', '#1 post tile', 'text'], ['topTopic', 'Top topic tile', 'line'], ['signoff', 'Sign-off', 'text'], ['mineLead', 'Make-your-own lead-in', 'line'], ['mineUrl', 'Make-your-own link', 'line']],
};

/** Example text shown in empty fields. Synthetic; never rendered. */
export const PLACEHOLDERS = {
  'cover.tagline': 'Let\'s get into it.',
  'posts.punchline': 'Quality over quantity. Allegedly.',
  'posts.listIntro': 'In the meantime I shipped:',
  'topics.weekendLine': 'Weekends were for the garden.',
  'topPosts.t3line': 'Apparently you like a chart.',
  'topPosts.t2line': 'Noted for next year.',
  'topPost.punchline': 'The algorithm has spoken.',
  'reach.aside': 'Hi, new people.',
  'range.closing': 'Range, not chaos.',
  'inbox.rangeLine': 'from a startup CTO role to a bakery manager.',
  'inbox.punchline': 'Not that kind of engineer. Thanks, though.',
  'jobSearch.closing': 'Picky, and proud of it.',
  'alterEgo.punchline': 'Close enough, LinkedIn.',
  'labels.labelsPunch': 'Fair.',
  'labels.ratingsPunch': 'I\'ll take it.',
  'substack.ask': 'Come read along.',
};

function postDate(stats, answers, i) {
  const key = answers.analytics.top[i].post;
  const p = key && stats.posts.posts.find(x => x.link === key);
  return p ? localParts(p.date, stats.tz) : null;
}

/** Default copy for every field, from stats and answers. The user edits these in the copy step. */
export function defaultCopy(stats, answers, d) {
  const { year, tz } = stats;
  const name = (answers.firstName || stats.firstName || '').trim();
  const a = answers.analytics;
  const posts = stats.posts;
  const c = {};

  c.cover = { name, subtitle: 'A year of LinkedIn, by the numbers.', tagline: '' };

  let compare = '';
  if (posts.prior) {
    if (posts.count < posts.prior) compare = `Down from ${fmt(posts.prior)} in ${year - 1}.`;
    else if (posts.count > posts.prior) compare = `Up from ${fmt(posts.prior)} in ${year - 1}.`;
    else compare = `Same as ${year - 1}.`;
  }
  const shipped = (answers.shipped || []).filter(s => s.trim());
  c.posts = { compare, punchline: '', listIntro: '', list: shipped.join('\n') };

  let intro = '';
  if (posts.first) {
    const t = topicOfPost(posts.first, answers.topics || []);
    intro = `First post: ${monthDay(posts.first.local)}${t ? `, on ${lowerFirst(t)}` : ''}. In ${year} I focused on:`;
  }
  let rhythm = '';
  if (posts.count) {
    const days = posts.weekend === 0 ? 'Monday to Friday' : `${Math.round(100 * (posts.count - posts.weekend) / posts.count)}% on weekdays`;
    const peak = posts.peak && posts.peak.share >= 0.3 ? `, mostly ${windowLabel(posts.peak.start, posts.peak.len)} ${zoneName(tz)}` : '';
    rhythm = `${days}${peak}.`;
  }
  c.topics = { intro, rhythm, weekend: posts.count ? (posts.weekend ? `${posts.weekend} weekend ${plural(posts.weekend, 'post', 'posts')}.` : 'No weekend posts.') : '', weekendLine: '' };

  c.topPosts = {
    teaser: posts.count ? `${fmt(posts.count)} posts. A few of them landed.` : '',
    t3title: a.top[2].title, t3line: '', t2title: a.top[1].title, t2line: '',
  };

  const d1 = postDate(stats, answers, 0);
  const gain = num(a.nextDayFollowers);
  c.topPost = {
    quote: a.top[0].title,
    date: d1 ? `${monthDay(d1)}.` : '',
    nextDay: gain ? `The next day: *+${fmt(gain)} ${plural(gain, 'follower', 'followers')}*${a.bestDay ? ', more than any other day' : ''}.` : '',
    punchline: '',
  };

  const reached = num(a.reached), outside = num(a.outsidePct), followers = num(a.followers), prior = num(a.followersPrior);
  let growth = num(a.growthPct);
  if (growth == null && followers && prior) growth = Math.round(100 * (followers - prior) / prior);
  let followersLine = '';
  if (followers) {
    followersLine = `${fmt(followers)} followers`;
    if (growth) followersLine += `, ${growth > 0 ? '+' : '−'}${Math.abs(growth)}% since ${year - 1}`;
    followersLine += '.';
  }
  c.reach = {
    callout: reached === 1 ? 'Person' : 'People',
    sentence: reached ? `saw my posts.${outside != null ? ` ${outside}% were outside my network.` : ''}` : '',
    aside: '',
    followers: followersLine,
  };

  const opts = statOptions(stats, answers, d);
  const optText = id => (opts.find(o => o.id === id) || {}).text || '';
  c.desk = { time: answers.desk.time || '', place: answers.desk.place || 'Desk' };
  (answers.desk.objects || []).slice(0, 5).forEach((o, i) => {
    c.desk[`o${i}`] = o.object || '';
    c.desk[`o${i}line`] = [o.stat ? optText(o.stat) : (o.fact || ''), o.because].map(s => (s || '').trim()).filter(Boolean).join(' · ');
  });

  c.range = { closing: '' };
  (answers.range.roles || []).slice(0, 4).forEach((r, i) => {
    c.range[`r${i}`] = r.name || '';
    const t = optText(r.stat);
    c.range[`r${i}line`] = t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : '';
  });

  c.network = { callout: `new ${plural(stats.network.count, 'connection', 'connections')} accepted.` };

  c.inbox = { callout: `new role ${plural(d.inboxCount, 'opportunity', 'opportunities')}.`, rangeLine: '', punchline: '' };

  const j = answers.job;
  const applied = num(j.applied), interviewed = num(j.interviewed), interviews = num(j.interviews), finals = num(j.finals), walked = num(j.walkedAway);
  let interviewsLine = '';
  if (interviews) interviewsLine = `${fmt(interviews)} ${plural(interviews, 'interview', 'interviews')} total.`;
  if (finals) interviewsLine += `${interviewsLine ? ' ' : ''}${fmt(finals)} final ${plural(finals, 'round', 'rounds')}${j.detail && j.detail.trim() ? `, ${j.detail.trim().replace(/\.$/, '')}` : ''}.`;
  c.jobSearch = {
    sentence: `${plural(applied, 'application', 'applications')} turned into interviews.`,
    interviewsLine,
    walkedLine: walked ? `Walked away from ${fmt(walked)} ${plural(walked, 'role', 'roles')}.` : '',
    closing: '',
  };

  const ae = stats.alter;
  const facts = [];
  if (ae.gradYear) facts.push(`graduated in ${ae.gradYear}`);
  if (ae.experience) facts.push(`${ae.experience} of experience`);
  c.alterEgo = {
    label: 'According to LinkedIn I\'m',
    big: [ae.gender && `${ae.gender}.`, ae.age && `${ae.age}.`].filter(Boolean).join('\n'),
    skills: answers.alter.skills.length ? `${answers.alter.skills.join(', ')}.` : '',
    interests: answers.alter.interests.length ? `${answers.alter.interests.join(', ')}.` : '',
    also: answers.alter.also.length ? answers.alter.also.map(s => `${s.replace(/\.$/, '')}.`).join(' ') : '',
    facts: facts.length ? `LinkedIn also thinks I ${facts.length === 2 ? `${facts[0]}, with ${facts[1]}` : (ae.gradYear ? facts[0] : `have ${facts[0]}`)}.` : '',
    punchline: '',
  };

  const r = stats.ratings;
  const chosenTopics = answers.ratings.topics || r.topics.map(t => t.topic);
  const chosenMatches = answers.ratings.matches || r.matches.slice(0, 3);
  const cats = [...new Set(r.topics.filter(t => chosenTopics.includes(t.topic)).flatMap(t => t.categories))];
  const labels = answers.labels || stats.labels;
  c.labels = {
    chips: labels.map(l => `${l.replace(/\.$/, '')}.`).join('\n'),
    labelsPunch: '',
    leadIn: 'LinkedIn scored me',
    topicsLine: chosenTopics.length ? `${answers.ratings.nameCategory && cats.length ? `for ${joinList(cats.map(x => x.toLowerCase()))}, ` : ''}on topics: *${joinList(chosenTopics)}*.` : '',
    matchesLine: chosenMatches.length ? `High topic ${plural(chosenMatches.length, 'match', 'matches')}: ${joinList(chosenMatches)}.` : '',
    ratingsPunch: '',
  };

  const sb = answers.substack;
  const articles = num(sb.articles), monthArticles = num(sb.monthArticles), monthViews = num(sb.monthViews);
  let monthLine = '';
  if (sb.month && sb.month.trim()) {
    monthLine = `Most-read month: ${sb.month.trim()}`;
    if (monthArticles) monthLine += `, ${fmt(monthArticles)} ${plural(monthArticles, 'article', 'articles')}`;
    if (monthViews) monthLine += `, ${fmt(monthViews)} views`;
    monthLine += '.';
  }
  const topics = String(sb.topics || '').split(/\s*[,·;]\s*/).filter(Boolean);
  c.substack = {
    callout: plural(articles, 'article', 'articles'),
    monthLine,
    top: (sb.top || []).filter(t => t.title && t.title.trim()).map(t => `${t.title.trim()}${num(t.views) != null ? ` — ${fmt(num(t.views))} views` : ''}`).join('\n'),
    topics: topics.length ? `Topics: ${topics.join(' · ')}` : '',
    ask: '',
    url: (sb.url || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, ''),
  };

  const imp1 = num(a.top[0].impressions);
  c.summary = {
    label: `${possessive(name)} ${year}`,
    topPost: a.top[0].title && imp1 ? `"${a.top[0].title.replace(/[.!?]$/, '')}" — ${fmt(imp1)} impressions` : '',
    topTopic: d.top[0] ? d.top[0].name : '',
    signoff: `See you in ${year + 1}.`,
    mineLead: 'Make your own:',
    mineUrl: 'github.com/jbunnystruggle/LinkedInWrapped',
  };
  return c;
}

/** Default copy with the user's edits applied. A field the user edited keeps their text. */
export function copyFor(stats, answers, d) {
  const base = defaultCopy(stats, answers, d);
  const out = {};
  for (const s of SLIDES) {
    const allowed = new Set((FIELDS[s.id] || []).map(f => f[0]));
    const edits = Object.entries((answers.copy || {})[s.id] || {}).filter(([k, v]) => allowed.has(k) && typeof v === 'string');
    out[s.id] = { ...base[s.id], ...Object.fromEntries(edits) };
  }
  return out;
}

const has = v => !!(v && String(v).trim());

/**
 * Builds the deck: each slide with include/skip, the reason when skipped, its copy and its data.
 * Slides with missing inputs are skipped. Numbers and the eyebrow total count only included slides.
 */
export function buildDeck(stats, answers) {
  const d = derive(stats, answers);
  const copy = copyFor(stats, answers, d);
  const options = statOptions(stats, answers, d);
  const a = answers.analytics;
  const j = answers.job;
  const slides = SLIDES.map(s => ({ ...s, copy: copy[s.id], data: {}, missing: [] }));
  const S = Object.fromEntries(slides.map(s => [s.id, s]));
  const need = (s, ok, msg) => { if (!ok) s.missing.push(msg); };

  need(S.cover, has(copy.cover.name), 'first name');
  S.cover.data = { year: stats.year };

  need(S.posts, stats.posts.count > 0, `posts in ${stats.year} (Shares.csv)`);
  S.posts.data = { count: stats.posts.count };

  need(S.topics, stats.posts.count > 0, `posts in ${stats.year}`);
  need(S.topics, d.top.length > 0, 'at least one confirmed topic');
  S.topics.data = { rows: d.top.map(t => ({ name: t.name, count: t.count, approx: t.approx })) };

  need(S.topPosts, has(a.top[1].title) && num(a.top[1].impressions) != null, '#2 post title and impressions');
  S.topPosts.data = { t2imp: num(a.top[1].impressions), t3imp: num(a.top[2].impressions), has3: has(a.top[2].title) && num(a.top[2].impressions) != null };

  need(S.topPost, has(a.top[0].title) && num(a.top[0].impressions) != null, '#1 post title and impressions');
  S.topPost.data = { impressions: num(a.top[0].impressions), engagements: num(a.top[0].engagements) };

  need(S.reach, num(a.reached) != null, 'people reached');
  S.reach.data = { reached: num(a.reached) };

  const dIssues = deskIssues(answers.desk, options);
  need(S.desk, dIssues.length === 0, 'desk objects with evidence (see step 3)');
  S.desk.data = { icons: (answers.desk.objects || []).slice(0, 5).map(o => o.icon || 'sparkle') };
  S.desk.issues = dIssues;

  const rIssues = rangeIssues(answers.range, options);
  need(S.range, rIssues.length === 0, 'four range roles (see step 3)');
  S.range.issues = rIssues;

  need(S.network, stats.network.count > 0, `connections in ${stats.year} (Connections.csv)`);
  S.network.data = { count: stats.network.count, buckets: BUCKET_DISPLAY.map(id => ({ id, n: stats.network.buckets[id], ...BUCKETS.find(b => b.id === id) })).filter(b => b.n > 0) };

  need(S.inbox, d.inboxCount > 0, 'at least one confirmed inbox thread');
  S.inbox.data = { count: d.inboxCount, recruiters: d.recruiters, hm: d.hm };

  need(S.jobSearch, num(j.applied) != null && num(j.interviewed) != null, 'companies applied to and interviewed with');
  S.jobSearch.data = { applied: num(j.applied), interviewed: num(j.interviewed) };

  need(S.alterEgo, has(copy.alterEgo.big), 'inferred gender or age (Ad_Targeting.csv)');

  const showLabels = has(copy.labels.chips);
  const showRatings = stats.ratings.max != null && has(copy.labels.topicsLine);
  need(S.labels, showLabels || showRatings, 'labels or knowledge scores (Inferences_about_you.csv, Inferred Credibility Scores.csv)');
  S.labels.data = { showLabels, showRatings, max: stats.ratings.max, outOf: stats.ratings.outOf };

  need(S.substack, num(answers.substack.articles) != null, 'Substack article count');
  S.substack.data = { count: num(answers.substack.articles) };

  const tiles = [];
  if (stats.posts.count) tiles.push({ label: 'POSTS', value: fmt(stats.posts.count) });
  if (num(a.reached) != null) tiles.push({ label: 'PEOPLE REACHED', value: fmt(num(a.reached)) });
  if (num(j.interviews) != null) tiles.push({ label: 'INTERVIEWS', value: fmt(num(j.interviews)) });
  const roles = rIssues.length === 0 ? [0, 1, 2, 3].map(i => copy.range[`r${i}`]).filter(has) : [];
  S.summary.data = { tiles, roles };
  const filled = tiles.length + (has(copy.summary.topPost) ? 1 : 0) + (has(copy.summary.topTopic) ? 1 : 0) + (roles.length ? 1 : 0);
  need(S.summary, filled >= 2, 'at least two stats for the summary');

  for (const s of slides) s.include = s.missing.length === 0;
  const included = slides.filter(s => s.include);
  included.forEach((s, i) => { s.n = i + 1; s.total = included.length; });
  return { slides, included, derived: d, options };
}

export { MONTH_NAMES };
