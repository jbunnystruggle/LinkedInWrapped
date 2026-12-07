// Reads LinkedIn's "Get a copy of your data" export. Pure functions: file text in, plain objects out.
// Export contents are treated as data only: nothing in them is executed, followed or rendered as HTML.

import { readTable, parseCSV } from './csv.js';
import { parseDate, idTime } from './dates.js';

/** The files the generator reads, by their base name in the export. */
export const FILES = {
  profile: 'Profile',
  shares: 'Shares',
  comments: 'Comments',
  reactions: 'Reactions',
  connections: 'Connections',
  messages: 'messages',
  adTargeting: 'Ad_Targeting',
  inferences: 'Inferences_about_you',
  topical: 'Topical_profile_inferences_alpha',
  credibility: 'Inferred Credibility Scores',
};

const escapeRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FILE_RX = Object.entries(FILES).map(([key, base]) => [key, new RegExp(`^${escapeRx(base)}(?:_\\d+)?\\.csv$`)]);

/**
 * Which export file a path is, by exact base name. Some exports append a numeric suffix
 * (Shares_31946533.csv). Profile.csv matches; Profile Summary.csv does not.
 */
export function fileKey(path) {
  const name = String(path || '').split(/[\\/]/).pop();
  for (const [key, rx] of FILE_RX) if (rx.test(name)) return key;
  return null;
}

/** The download date LinkedIn puts in the archive name (Complete_LinkedInDataExport_12-05-2026), or null. */
export function exportDate(name) {
  const m = String(name || '').match(/(\d{2})-(\d{2})-(\d{4})/);
  return m ? Date.UTC(+m[3], +m[1] - 1, +m[2]) : null;
}

/** Splits a LinkedIn post link into its URN kind and ID, plus the comment ID when the link points at a comment. */
export function parseUrn(link) {
  let u = String(link || '');
  try { u = decodeURIComponent(u); } catch { /* keep raw */ }
  const m = u.match(/urn:li:(activity|share|ugcPost|article|groupPost|linkedInArticle):([\d-]+)/);
  const c = u.match(/urn:li:comment:\((\w+):(\d+),(\d+)\)/);
  const id = m ? m[2].split('-').pop() : '';
  return { kind: m ? m[1] : '', id, time: idTime(id), commentId: c ? c[3] : '', commentTime: c ? idTime(c[3]) : null };
}

export function parseProfile(text) {
  const [p] = readTable(text, ['First Name', 'Last Name'], { file: 'Profile.csv' });
  return { firstName: (p && p['First Name']) || '', lastName: (p && p['Last Name']) || '' };
}

export function parseShares(text) {
  return readTable(text, ['Date', 'ShareLink'], { file: 'Shares.csv' }).map(o => ({
    date: parseDate(o.Date),
    link: o.ShareLink,
    text: o.ShareCommentary || '',
    sharedUrl: o.SharedUrl || '',
    mediaUrl: o.MediaUrl || '',
    urn: parseUrn(o.ShareLink),
  })).filter(s => s.date);
}

export function parseComments(text) {
  return readTable(text, ['Date', 'Link', 'Message'], { file: 'Comments.csv', backslash: true }).map(o => ({
    date: parseDate(o.Date),
    link: o.Link,
    message: o.Message || '',
    urn: parseUrn(o.Link),
  })).filter(c => c.date);
}

export function parseReactions(text) {
  return readTable(text, ['Date', 'Type', 'Link'], { file: 'Reactions.csv' }).map(o => ({
    date: parseDate(o.Date),
    type: (o.Type || '').toUpperCase(),
    link: o.Link,
    urn: parseUrn(o.Link),
  })).filter(r => r.date);
}

/** Connections.csv starts with a "Notes:" preamble; the header row is found by its column names. */
export function parseConnections(text) {
  return readTable(text, ['First Name', 'Last Name', 'Connected On'], { file: 'Connections.csv' }).map(o => ({
    first: o['First Name'] || '',
    last: o['Last Name'] || '',
    url: o.URL || '',
    company: o.Company || '',
    position: o.Position || '',
    connectedOn: parseDate(o['Connected On']),
  })).filter(c => c.connectedOn && (c.url || c.first || c.last));
}

export const normUrl = u => (u || '').trim().replace(/\/+$/, '').toLowerCase();

export function parseMessages(text) {
  return readTable(text, ['CONVERSATION ID', 'DATE'], { file: 'messages.csv' }).map(o => ({
    conv: o['CONVERSATION ID'],
    title: o['CONVERSATION TITLE'] || '',
    from: o.FROM || '',
    sender: normUrl(o['SENDER PROFILE URL']),
    recipients: (o['RECIPIENT PROFILE URLS'] || '').split(',').map(normUrl).filter(Boolean),
    rawDate: o.DATE,
    date: parseDate(o.DATE),
    subject: o.SUBJECT || '',
    content: o.CONTENT || '',
    folder: (o.FOLDER || '').toUpperCase(),
  })).filter(m => m.conv && m.date);
}

const splitList = v => [...new Set(String(v || '').split(';').map(s => s.trim()).filter(Boolean))];

/** Ad_Targeting.csv is one row of semicolon-separated lists. */
export function parseAdTargeting(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return {};
  const out = {};
  rows[0].forEach((h, j) => {
    const key = h.trim();
    if (!key) return;
    out[key] = splitList([...(out[key] || []), ...splitList(rows[1][j])].join(';'));
  });
  return out;
}

export function parseInferences(text) {
  return readTable(text, ['Category', 'Type of inference', 'Inference'], { file: 'Inferences_about_you.csv' }).map(o => ({
    category: o.Category,
    type: o['Type of inference'],
    description: o.Description || '',
    value: o.Inference,
  }));
}

export function parseTopical(text) {
  return readTable(text, ['ScoreType', 'Topic', 'Value'], { file: 'Topical_profile_inferences_alpha.csv' }).map(o => ({
    scoreType: o.ScoreType,
    topic: o.Topic,
    value: o.Value,
    type: o.Type || '',
  }));
}

/**
 * Inferred Credibility Scores.csv: ScoreType, Topic, Category, Range, then one column per date.
 * Each row keeps its most recent dated value.
 */
export function parseCredibility(text) {
  const rows = parseCSV(text);
  if (!rows.length) return [];
  const header = rows[0].map(h => h.trim());
  const dated = header.map((h, j) => ({ j, t: /^\d{4}-\d{2}-\d{2}$/.test(h) ? Date.parse(h) : NaN }))
    .filter(x => !Number.isNaN(x.t))
    .sort((a, b) => b.t - a.t);
  return rows.slice(1).filter(r => r.some(c => c.trim())).map(r => {
    const latest = dated.find(x => (r[x.j] || '').trim() !== '');
    return {
      scoreType: (r[0] || '').trim(),
      topic: (r[1] || '').trim(),
      category: (r[2] || '').trim(),
      range: (r[3] || '').trim(),
      value: latest ? parseFloat(r[latest.j]) : null,
      asOf: latest ? header[latest.j] : '',
    };
  });
}

const PARSERS = {
  profile: parseProfile, shares: parseShares, comments: parseComments, reactions: parseReactions,
  connections: parseConnections, messages: parseMessages, adTargeting: parseAdTargeting,
  inferences: parseInferences, topical: parseTopical, credibility: parseCredibility,
};

/**
 * One export: {name, files: [{path, text}]} → {name, date, data: {key: parsed}, errors: [...]}.
 * Unknown files are ignored. A file that fails to parse is reported, not fatal.
 */
export function parseExport({ name, files }) {
  const data = {};
  const errors = [];
  for (const f of files) {
    const key = fileKey(f.path);
    if (!key || data[key]) continue;
    try { data[key] = PARSERS[key](f.text); }
    catch (e) { errors.push(`${f.path}: ${e.message}`); }
  }
  return { name, date: exportDate(name), data, errors };
}

function dedupe(list, keyOf) {
  const seen = new Map();
  for (const x of list) seen.set(keyOf(x), x);
  return [...seen.values()];
}

/**
 * Combines several exports. Lists are merged and de-duplicated (messages by conversation ID, date and
 * sender). Single-snapshot files (profile, ad targeting, inferences, scores) come from the newest export
 * that has them, so a file a newer export dropped is still read from an older one.
 */
export function mergeExports(parsed) {
  const order = parsed.map((p, i) => ({ p, i })).sort((a, b) => (a.p.date ?? -Infinity) - (b.p.date ?? -Infinity) || a.i - b.i).map(x => x.p);
  const all = key => order.flatMap(p => p.data[key] || []);
  const newest = key => { for (let k = order.length - 1; k >= 0; k--) if (order[k].data[key]) return order[k].data[key]; return null; };
  const t = d => (d ? d.getTime() : '');
  return {
    profile: newest('profile'),
    shares: dedupe(all('shares'), s => s.link || `${t(s.date)}|${s.text.slice(0, 80)}`).sort((a, b) => a.date - b.date),
    comments: dedupe(all('comments'), c => `${t(c.date)}|${c.link}|${c.message.slice(0, 80)}`).sort((a, b) => a.date - b.date),
    reactions: dedupe(all('reactions'), r => `${t(r.date)}|${r.type}|${r.link}`).sort((a, b) => a.date - b.date),
    connections: dedupe(all('connections'), c => normUrl(c.url) || `${c.first}|${c.last}|${t(c.connectedOn)}`),
    messages: dedupe(all('messages'), m => `${m.conv}|${m.rawDate}|${m.sender}`).sort((a, b) => a.date - b.date),
    adTargeting: newest('adTargeting'),
    inferences: newest('inferences'),
    topical: newest('topical'),
    credibility: newest('credibility'),
    sources: order.map(p => ({ name: p.name, files: Object.keys(p.data), errors: p.errors })),
  };
}
