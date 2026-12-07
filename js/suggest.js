// Suggestions the user confirms: topic clusters, inbox threads about roles, pushback comments.
// Pure heuristics, run locally. Nothing here is final; every suggestion is shown for the user to accept or change.

const STOP = new Set(`a about above after again against all also am an and any are aren't as at be because been before being
below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each even ever every
few for from further get gets getting got had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself
him himself his how how's however i i'd i'll i'm i've if in into is isn't it it's its itself just let's like made make makes making
many may me more most much must mustn't my myself new no nor not now of off on once one only or other ought our ours ourselves out
over own really same say said see shan't she she'd she'll she's should shouldn't so some still such take than that that's the their
theirs them themselves then there there's these they they'd they'll they're they've thing things think this those though through
time to today too two under until up upon us use used using very via want was wasn't way we we'd we'll we're we've well were weren't
what what's when when's where where's which while who who's whom why why's will with without won't would wouldn't year years yet you
you'd you'll you're you've your yours yourself yourselves week weeks day days back first last next going know need needs lot lots
something someone everyone people work working great good better best big little long right part help helps share sharing post posts
posted read reading here's thanks thank love loved excited proud happy glad come comes came look looking looks find found give
gives keep keeps start started thought want wanted world`.split(/\s+/));

const words = text => (String(text || '').toLowerCase()
  .replace(/https?:\/\/\S+/g, ' ')
  .replace(/[’]/g, "'")
  .match(/#?[\p{L}][\p{L}\p{N}'-]{2,}/gu) || [])
  .map(w => w.replace(/^#/, '').replace(/'s$/, '').replace(/^-+|-+$/g, ''))
  .filter(w => w.length > 2 && !STOP.has(w));

const cap = s => s.replace(/(^|\s)\p{L}/gu, c => c.toUpperCase());

/**
 * Proposes topic clusters from the year's posts: repeatedly takes the most common remaining term,
 * gathers the terms that mostly co-occur with it, and assigns those posts. Returns
 * [{name, keywords}] in priority order; the user renames, merges and edits them.
 */
export function proposeTopics(posts, { max = 8, minPosts = 2 } = {}) {
  const docs = (posts || []).map(p => new Set(words(p.text)));
  let remaining = docs.map((_, i) => i);
  const topics = [];
  while (topics.length < max && remaining.length) {
    const df = new Map();
    for (const i of remaining) for (const w of docs[i]) df.set(w, (df.get(w) || 0) + 1);
    const ranked = [...df].filter(([, n]) => n >= minPosts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (!ranked.length) break;
    const [seed] = ranked[0];
    const inCluster = remaining.filter(i => docs[i].has(seed));
    const keywords = [seed];
    for (const [w, n] of ranked.slice(1, 40)) {
      if (keywords.length >= 4) break;
      const together = inCluster.filter(i => docs[i].has(w)).length;
      if (together >= minPosts && together / n >= 0.6) keywords.push(w);
    }
    const members = new Set(remaining.filter(i => keywords.some(k => docs[i].has(k))));
    topics.push({ name: cap(seed), keywords });
    remaining = remaining.filter(i => !members.has(i));
  }
  return topics;
}

/* ---------- inbox ---------- */

const ROLE_RX = /\b(role|roles|position|positions|opportunit\w*|hiring|hire|recruit\w*|job|jobs|opening|openings|candidate|candidates|interview\w*|talent|headhunt\w*|your background|your experience|your profile|search for an?|looking for an?)\b/i;
const PITCH_RX = /\b(course|courses|cohort|bootcamp|webinar|masterclass|certification program|program fee|enroll\w*|invest\w*|fundrais\w*|raising|pitch deck|seed round|demo|free trial|our (platform|product|services|agency|software|tool)|pricing|sponsor\w*|book a call|lead generation|outsourc\w*)\b/i;
const RECRUITER_RX = /\b(recruit\w*|talent acquisition|talent partner|sourcer|headhunt\w*|on behalf of|my client|our client|search firm|staffing|agency)\b/i;

/**
 * Flags an inbox thread for the user to confirm: does it mention a role, and is it a recruiter or a
 * hiring manager/founder? Course, program, sales and investor pitches are flagged as excluded.
 */
export function flagThread(t) {
  const text = `${t.title || ''} ${t.subject || ''} ${t.text || ''}`;
  const role = ROLE_RX.test(text);
  const pitch = PITCH_RX.test(text);
  const recruiter = RECRUITER_RX.test(t.position || '') || RECRUITER_RX.test(text);
  return { role, pitch, suggested: role && !pitch, kind: recruiter ? 'recruiter' : 'hm' };
}

/* ---------- pushback comments ---------- */

const STRONG = [
  /\bdisagree\b/i, /\bpush(ing)? ?back\b/i, /\bcounter-? ?point\b/i, /\brespectfully\b/i, /\bi'?d argue\b/i, /\bskeptic\w*\b/i,
  /\bnot (so |entirely )?sure\b/i, /\bi worry\b/i, /\bthe (problem|risk|issue|catch) (is|with|here)\b/i, /\bhype\b/i,
  /\bcheckbox\b/i, /\boverlook\w*\b/i, /\bmissing the\b/i, /\bi'?m not convinced\b/i, /\bwith all due respect\b/i,
];
const WEAK = [
  /\bbut\b/i, /\bhowever\b/i, /\bunless\b/i, /\bactually\b/i, /\bconcern\w*\b/i, /\bcareful\b/i, /\baccountab\w*\b/i,
  /\b(isn|aren|doesn|shouldn|won|can)'?t\b/i, /\brisk\w*\b/i,
];

/** Scores a comment for pushback: 2 per strong signal, 1 per weak one. */
export function pushbackScore(text) {
  const t = text || '';
  return STRONG.reduce((n, rx) => n + (rx.test(t) ? 2 : 0), 0) + WEAK.reduce((n, rx) => n + (rx.test(t) ? 1 : 0), 0);
}

/** Candidates (score 2+), strongest first; score 3+ is pre-selected for the user to confirm. */
export function proposePushback(comments, { show = 2, min = 3 } = {}) {
  return (comments || [])
    .map(c => ({ ...c, score: pushbackScore(c.message) }))
    .filter(c => c.score >= show)
    .sort((a, b) => b.score - a.score || a.date - b.date)
    .map(c => ({ ...c, suggested: c.score >= min }));
}

/** Stable key for a comment, for remembering the user's choice. */
export const commentKey = c => `${c.date.getTime()}|${(c.urn && c.urn.id) || ''}`;
