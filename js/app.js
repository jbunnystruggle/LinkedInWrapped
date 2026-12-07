// LinkedIn Wrapped — the page. Loads the export locally, collects the numbers the export lacks,
// asks the user to confirm suggestions and approve copy, then renders slides and a PDF.
// Export contents are displayed as escaped text only; nothing in them is executed or followed.

import { parseExport, mergeExports, fileKey } from './export.js';
import { computeStats, defaultYear, yearOf, possessive } from './stats.js';
import { localParts, monthDay, hourLabel, isValidTimeZone } from './dates.js';
import { proposeTopics, commentKey } from './suggest.js';
import {
  defaultAnswers, withDefaults, derive, statOptions, rangeSuggestions, deskIssues, rangeIssues,
  buildDeck, defaultCopy, FIELDS, PLACEHOLDERS, SOURCES, num, fmt,
} from './deck.js';
import { renderSlide, esc } from './slides.js';
import { DESK_ICONS, DESK_ICON_NAMES } from './icons.js';
import { layout, fontsReady, slidesToPdf } from './render.js';
import * as store from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const S = {
  mode: 'own',
  parsed: [],
  data: null,
  stats: null,
  answers: defaultAnswers(),
  step: 1,
};

/* ---------- answers: get/set by path, save ---------- */

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}
function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (const k of keys.slice(0, -1)) {
    if (o[k] == null) o[k] = /^\d+$/.test(k) ? [] : {};
    o = o[k];
  }
  o[keys[keys.length - 1]] = value;
}

let saveTimer = null;
function changed({ keepApproval = false } = {}) {
  if (!keepApproval && S.answers.approved) {
    S.answers.approved = false;
    updateNav();
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => store.save(S.mode, S.answers), 250);
}

/* ---------- loading ---------- */

function readEntry(entry) {
  return new Promise(resolve => {
    if (entry.isFile) {
      entry.file(f => resolve([{ file: f, path: entry.fullPath.replace(/^\//, '') }]), () => resolve([]));
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      const all = [];
      const next = () => reader.readEntries(async batch => {
        if (!batch.length) {
          const nested = await Promise.all(all.map(readEntry));
          resolve(nested.flat());
        } else { all.push(...batch); next(); }
      }, () => resolve([]));
      next();
    } else resolve([]);
  });
}

async function itemsFromDrop(dt) {
  const entries = [...(dt.items || [])].map(i => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
  if (entries.length) return (await Promise.all(entries.map(readEntry))).flat();
  return [...(dt.files || [])].map(f => ({ file: f, path: f.name }));
}

/** Each .zip is one export; each top-level folder is one export; loose CSVs form one more. */
function groupExports(items) {
  const groups = new Map();
  for (const it of items) {
    const parts = it.path.split('/');
    if (/\.zip$/i.test(it.file.name)) groups.set(`zip:${it.path}`, { name: it.file.name.replace(/\.zip$/i, ''), zip: it.file, items: [] });
    else if (parts.length > 1) {
      const k = `dir:${parts[0]}`;
      if (!groups.has(k)) groups.set(k, { name: parts[0], items: [] });
      groups.get(k).items.push(it);
    } else {
      if (!groups.has('loose')) groups.set('loose', { name: 'Individual files', items: [] });
      groups.get('loose').items.push(it);
    }
  }
  return [...groups.values()];
}

async function readGroup(g) {
  const files = [];
  if (g.zip) {
    const zip = await window.JSZip.loadAsync(g.zip);
    for (const entry of Object.values(zip.files)) {
      if (entry.dir || !fileKey(entry.name)) continue;
      files.push({ path: entry.name, text: await entry.async('string') });
    }
  } else {
    for (const it of g.items) if (fileKey(it.path)) files.push({ path: it.path, text: await it.file.text() });
  }
  return { name: g.name, files };
}

async function loadItems(items, { sample = false } = {}) {
  const err = $('#loadError');
  err.hidden = true;
  try {
    const groups = groupExports(items);
    const read = await Promise.all(groups.map(readGroup));
    const usable = read.filter(r => r.files.length);
    if (!usable.length) throw new Error('No LinkedIn export files found. Drop the export .zip, its folder, or files like Shares.csv and Connections.csv.');
    if (sample !== (S.mode === 'sample') || sample) S.parsed = [];
    S.parsed.push(...usable.map(parseExport));
    await setMode(sample ? 'sample' : 'own');
    afterLoad();
  } catch (e) {
    err.textContent = e.message || String(e);
    err.hidden = false;
  }
}

async function setMode(mode) {
  if (S.mode === mode && S.data) return;
  S.mode = mode;
  let saved = store.load(mode);
  if (!saved && mode === 'sample') {
    try { saved = await (await fetch('sample/answers.json')).json(); } catch { saved = null; }
  }
  S.answers = withDefaults(saved);
}

async function loadSample() {
  const manifest = await (await fetch('sample/manifest.json')).json();
  const files = await Promise.all(manifest.files.map(async name => ({ name, text: await (await fetch(`sample/${name}`)).text() })));
  const items = files.map(f => ({ file: new File([f.text], f.name, { type: 'text/csv' }), path: `${manifest.name}/${f.name}` }));
  S.data = null;
  await loadItems(items, { sample: true });
}

function afterLoad() {
  S.data = mergeExports(S.parsed);
  const a = S.answers;
  if (!a.tz || !isValidTimeZone(a.tz)) a.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const years = new Set();
  for (const s of S.data.shares) years.add(yearOf(s.date, a.tz));
  for (const c of S.data.connections) years.add(yearOf(c.connectedOn, a.tz));
  for (const m of S.data.messages) years.add(yearOf(m.date, a.tz));
  if (!years.size) years.add(new Date().getFullYear());
  const list = [...years].filter(y => y > 2000).sort((x, y) => y - x);
  if (!a.year || !list.includes(a.year)) a.year = S.data.shares.length ? defaultYear(S.data, a.tz) : list[0];
  if (!a.firstName) a.firstName = (S.data.profile && S.data.profile.firstName.split(/\s+/)[0]) || '';
  recompute();

  $('#sources').innerHTML = S.data.sources.map(s => `<li><b>${esc(s.name)}</b><br>${s.files.map(f => `<span class="tag ok">${esc(f)}</span>`).join('')}${s.errors.map(e => `<div class="error small">${esc(e)}</div>`).join('')}</li>`).join('')
    + (S.mode === 'sample' ? '<li class="muted small">Sample data: a fictional person, generated by tools/make_sample.py.</li>' : '');
  $('#year').innerHTML = list.map(y => `<option${y === a.year ? ' selected' : ''}>${y}</option>`).join('');
  $('#firstName').value = a.firstName;
  $('#tz').value = a.tz;
  $('#loaded').hidden = false;
  changed({ keepApproval: true });
  updateNav();
}

function recompute() {
  const a = S.answers;
  S.stats = computeStats(S.data, { year: a.year, tz: a.tz });
  if (!a.topics) a.topics = proposeTopics(S.stats.posts.posts);
}

/* ---------- navigation ---------- */

function updateNav() {
  const ready = !!S.data;
  $$('.steps .step').forEach(b => {
    const n = +b.dataset.go;
    b.disabled = n > 1 && (!ready || (n === 5 && !S.answers.approved));
    b.classList.toggle('on', n === S.step);
  });
}

function go(n) {
  if (n > 1 && !S.data) return;
  if (n === 5 && !S.answers.approved) n = 4;
  S.step = n;
  for (let i = 1; i <= 5; i++) $(`#step${i}`).hidden = i !== n;
  ({ 2: renderNumbers, 3: renderConfirm, 4: renderCopy, 5: renderSlides })[n]?.();
  updateNav();
  window.scrollTo({ top: 0 });
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b && !b.disabled) go(+b.dataset.go);
});

/* ---------- step 1 wiring ---------- */

const drop = $('#drop');
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
drop.addEventListener('drop', async e => { e.preventDefault(); loadItems(await itemsFromDrop(e.dataTransfer)); });
$('#pickFiles').addEventListener('change', e => loadItems([...e.target.files].map(f => ({ file: f, path: f.name }))));
$('#pickFolder').addEventListener('change', e => loadItems([...e.target.files].map(f => ({ file: f, path: f.webkitRelativePath || f.name }))));
$('#trySample').addEventListener('click', () => loadSample().catch(err => { $('#loadError').textContent = `Couldn't load the sample: ${err.message}`; $('#loadError').hidden = false; }));
$('#firstName').addEventListener('input', e => { S.answers.firstName = e.target.value.trim(); changed(); });
$('#year').addEventListener('change', e => { S.answers.year = +e.target.value; recompute(); changed(); });
$('#tz').addEventListener('change', e => {
  const tz = e.target.value.trim();
  if (!isValidTimeZone(tz)) { e.target.value = S.answers.tz; return; }
  S.answers.tz = tz; recompute(); changed();
});
try { $('#tzList').innerHTML = Intl.supportedValuesOf('timeZone').map(z => `<option value="${z}">`).join(''); } catch { /* older browsers */ }
$('#startOver').addEventListener('click', () => {
  if (!confirm('Clear your saved answers and copy from this browser and start over?')) return;
  store.clearAll();
  location.reload();
});

/* ---------- generic bound inputs ---------- */

const field = (path, label, { placeholder = '', numeric = false, area = false, hint = '' } = {}) => {
  const v = getPath(S.answers, path) ?? '';
  const attrs = `data-path="${path}" placeholder="${esc(placeholder)}"${numeric ? ' inputmode="numeric" data-num="1"' : ''}`;
  return `<label>${esc(label)}${area ? `<textarea ${attrs} rows="2">${esc(v)}</textarea>` : `<input type="text" ${attrs} value="${esc(v)}">`}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>`;
};

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.path) {
    setPath(S.answers, el.dataset.path, el.value);
    changed();
    liveRefresh();
  } else if (el.dataset.list) {
    setPath(S.answers, el.dataset.list, el.value.split('\n'));
    changed();
  }
});

/* ---------- step 2: numbers ---------- */

const snippet = (s, n = 80) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const firstLine = s => snippet(String(s || '').split(/\n|(?<=[.!?])\s/)[0], 90).replace(/[.!?:]$/, '');

function postOptions(selected) {
  const posts = S.stats.posts.posts.slice().reverse();
  return `<option value="">Pick from your ${S.answers.year} posts (optional)</option>` + posts.map(p =>
    `<option value="${esc(p.link)}"${p.link === selected ? ' selected' : ''}>${esc(monthDay(p.local))} — ${esc(snippet(p.text, 70) || '(no text)')}</option>`).join('');
}

function renderNumbers() {
  const a = S.answers;
  const prior = a.year - 1;
  const topBlock = i => `<div class="card">
<h4>#${i + 1} post</h4>
<label>Post<select data-post="${i}">${postOptions(a.analytics.top[i].post)}</select></label>
<div class="grid3" style="margin-top:10px">
${field(`analytics.top.${i}.title`, 'Short title for the slide', { placeholder: 'What the post was about' })}
${field(`analytics.top.${i}.impressions`, 'Impressions', { numeric: true })}
${i === 0 ? field('analytics.top.0.engagements', 'Engagements', { numeric: true }) : ''}
</div></div>`;
  $('#step2').innerHTML = `
<h2>Add the numbers the export doesn't have</h2>
<p class="hint">LinkedIn's data export has no analytics. Copy these from LinkedIn's analytics pages for your posts and followers, set to the past 365 days. Leave anything blank and the slides that need it are skipped.</p>
<h3>Top posts</h3>
${topBlock(0)}${topBlock(1)}${topBlock(2)}
<div class="card"><h4>The day after your #1 post</h4>
<div class="grid2">${field('analytics.nextDayFollowers', 'New followers the next day', { numeric: true })}
<label style="align-self:end"><input type="checkbox" data-check="analytics.bestDay"${a.analytics.bestDay ? ' checked' : ''}> It was my best follower day of the year</label></div></div>
<h3>Reach and followers</h3>
<div class="card"><div class="grid3">
${field('analytics.reached', 'People reached (members reached)', { numeric: true })}
${field('analytics.outsidePct', '% outside your network', { numeric: true, placeholder: 'e.g. 60' })}
${field('analytics.followers', 'Followers now', { numeric: true })}
${field('analytics.followersPrior', `Followers at the start of ${a.year}`, { numeric: true, hint: 'Or enter the growth %:' })}
${field('analytics.growthPct', `Follower growth over ${prior} (%)`, { numeric: true })}
</div></div>
<h3>Job search <span class="muted small">(optional · totals only, no names)</span></h3>
<div class="card"><div class="grid3">
${field('job.applied', 'Companies applied to', { numeric: true })}
${field('job.interviewed', 'Companies that interviewed you', { numeric: true })}
${field('job.interviews', 'Interviews in total', { numeric: true })}
${field('job.finals', 'Final rounds', { numeric: true })}
${field('job.walkedAway', 'Roles you walked away from', { numeric: true, hint: 'Withdrawals count here, never as offers.' })}
${field('job.detail', 'Detail for the final rounds (optional)', { placeholder: 'e.g. including a take-home exercise' })}
</div></div>
<h3>What you shipped <span class="muted small">(optional · for My Posts and My Range)</span></h3>
<div class="card"><label>One per line<textarea data-list="shipped" rows="4" placeholder="a redesign&#10;a side project&#10;a workshop">${esc((a.shipped || []).join('\n'))}</textarea></label></div>
<h3>Substack <span class="muted small">(optional)</span></h3>
<div class="card"><div class="grid3">
${field('substack.articles', 'Articles published', { numeric: true })}
${field('substack.month', 'Most-read month', { placeholder: 'e.g. March' })}
${field('substack.monthArticles', 'Articles that month', { numeric: true })}
${field('substack.monthViews', 'Views that month', { numeric: true })}
${field('substack.url', 'Publication URL', { placeholder: 'yourname.substack.com' })}
${field('substack.topics', 'Topics (comma-separated)')}
</div>
<h4>Top 3 articles</h4>
${[0, 1, 2].map(i => `<div class="grid2">${field(`substack.top.${i}.title`, `#${i + 1} title`)}${field(`substack.top.${i}.views`, 'Views', { numeric: true })}</div>`).join('')}
</div>
<div class="row end"><button type="button" class="btn primary" data-go="3">Next: confirm suggestions</button></div>`;
}

document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.post !== undefined) {
    const i = +el.dataset.post;
    const t = S.answers.analytics.top[i];
    t.post = el.value;
    const p = S.stats.posts.posts.find(x => x.link === el.value);
    if (p && !t.title) {
      t.title = firstLine(p.text);
      const input = $(`[data-path="analytics.top.${i}.title"]`);
      if (input) input.value = t.title;
    }
    changed();
  } else if (el.dataset.check) {
    setPath(S.answers, el.dataset.check, el.checked);
    changed();
  }
});

/* ---------- step 3: confirm suggestions ---------- */

function renderConfirm() {
  $('#step3').innerHTML = `
<h2>Confirm the suggestions</h2>
<p class="hint">These are guesses from your data. Change anything that's off. Nothing here is sent anywhere.</p>
<h3>My Topics</h3><div class="card" id="pTopics"></div>
<h3>My Inbox</h3><div class="card" id="pInbox"></div>
<h3>Pushback comments</h3><div class="card" id="pPush"></div>
<h3>My Desk</h3><div class="card" id="pDesk"></div>
<h3>My Range</h3><div class="card" id="pRange"></div>
<h3>According to LinkedIn I'm</h3><div class="card" id="pAlter"></div>
<h3>My Labels &amp; Ratings</h3><div class="card" id="pLabels"></div>
<div class="row end"><button type="button" class="btn primary" data-go="4">Next: approve copy</button></div>`;
  renderTopics(); renderInbox(); renderPush(); renderDesk(); renderRange(); renderAlter(); renderLabels();
}

const D = () => derive(S.stats, S.answers);

function renderTopics() {
  const el = $('#pTopics');
  if (!el) return;
  const topics = S.answers.topics || [];
  const d = D();
  el.innerHTML = `<p class="hint">Each post counts toward the first topic in the list whose keywords it contains. The five biggest go on the slide. Type a count to override the keyword match; it's then shown as approximate (~).</p>
<div class="list">${topics.map((t, i) => {
    const a = d.assigned.topics[i];
    return `<div class="item"><div class="topic">
<input type="checkbox" data-merge="${i}" title="Select to merge">
<label>Name<input type="text" data-tname="${i}" value="${esc(t.name)}"></label>
<label>Keywords (comma-separated)<input type="text" data-tkw="${i}" value="${esc((t.keywords || []).join(', '))}"></label>
<label>Count<input type="text" inputmode="numeric" data-tcount="${i}" value="${esc(t.count ?? '')}" placeholder="${a ? a.matched : 0}"></label>
<div><button type="button" class="x" data-tmove="${i}:-1" title="Move up">↑</button><button type="button" class="x" data-tmove="${i}:1" title="Move down">↓</button><button type="button" class="x" data-tdel="${i}" title="Remove">✕</button></div>
</div><div class="meta" data-tmeta="${i}">${topicMeta(a)}</div></div>`;
  }).join('')}</div>
<p class="meta muted small" data-unassigned>${d.assigned.unassigned} of ${S.stats.posts.count} posts match no topic.</p>
<div class="row start"><button type="button" class="btn small" data-tadd>Add topic</button><button type="button" class="btn small ghost" data-tmergebtn>Merge selected</button><button type="button" class="btn small ghost" data-tsuggest>Suggest again</button></div>`;
}
const topicMeta = a => (a ? `${a.matched} matching ${a.matched === 1 ? 'post' : 'posts'}${a.examples.length ? `: ${a.examples.map(p => `“${esc(snippet(p.text, 60))}”`).join(' · ')}` : ''}` : '');

function refreshTopicCounts() {
  const d = D();
  d.assigned.topics.forEach((a, i) => { const m = $(`[data-tmeta="${i}"]`); if (m) m.innerHTML = topicMeta(a); const c = $(`[data-tcount="${i}"]`); if (c) c.placeholder = a.matched; });
  const u = $('[data-unassigned]');
  if (u) u.textContent = `${d.assigned.unassigned} of ${S.stats.posts.count} posts match no topic.`;
}

document.addEventListener('input', e => {
  const el = e.target;
  const t = S.answers.topics;
  if (el.dataset.tname !== undefined) { t[+el.dataset.tname].name = el.value; changed(); }
  else if (el.dataset.tkw !== undefined) { t[+el.dataset.tkw].keywords = el.value.split(',').map(s => s.trim()).filter(Boolean); changed(); refreshTopicCounts(); }
  else if (el.dataset.tcount !== undefined) { const v = el.value.trim(); if (v === '') delete t[+el.dataset.tcount].count; else t[+el.dataset.tcount].count = v; changed(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.tname !== undefined || el.dataset.tkw !== undefined || el.dataset.tcount !== undefined) { renderDesk(); renderRange(); }
});
document.addEventListener('click', e => {
  const el = e.target.closest('button');
  if (!el) return;
  const t = S.answers.topics;
  if (el.dataset.tadd !== undefined) { t.push({ name: '', keywords: [] }); }
  else if (el.dataset.tdel !== undefined) { t.splice(+el.dataset.tdel, 1); }
  else if (el.dataset.tmove) { const [i, dir] = el.dataset.tmove.split(':').map(Number); const j = i + dir; if (j < 0 || j >= t.length) return; [t[i], t[j]] = [t[j], t[i]]; }
  else if (el.dataset.tmergebtn !== undefined) {
    const idx = $$('[data-merge]:checked').map(c => +c.dataset.merge).sort((x, y) => x - y);
    if (idx.length < 2) return;
    const keep = t[idx[0]];
    keep.keywords = [...new Set(idx.flatMap(i => t[i].keywords || []))];
    delete keep.count;
    for (const i of idx.slice(1).reverse()) t.splice(i, 1);
  } else if (el.dataset.tsuggest !== undefined) {
    if (!confirm('Replace your topics with fresh suggestions?')) return;
    S.answers.topics = proposeTopics(S.stats.posts.posts);
  } else return;
  changed(); renderTopics(); renderDesk(); renderRange();
});

function renderInbox() {
  const el = $('#pInbox');
  const d = D();
  if (!S.stats.has.messages) { el.innerHTML = '<p class="muted">No messages.csv in this export, so My Inbox is skipped.</p>'; return; }
  const showAll = el.dataset.all === '1';
  const rows = d.inbox.filter(t => showAll || t.flag.role || t.include);
  el.innerHTML = `<p class="hint">Threads someone else started in ${S.answers.year}. Ones that mention roles, hiring or recruiting are pre-selected; course, program, sales and investor pitches are not. Check the ones that were about a role for you, and mark who sent them. Names never appear on the slides.</p>
<p data-inboxsum><b>${d.inboxCount}</b> selected · ${d.recruiters} from recruiters · ${d.hm} from hiring managers or founders</p>
<label><input type="checkbox" data-inboxall${showAll ? ' checked' : ''}> Show all ${d.inbox.length} threads started by others (not just flagged)</label>
<div class="list" style="margin-top:10px">${rows.length ? rows.map(t => `<div class="item${t.include ? '' : ' off'}" data-thread="${esc(t.conv)}"><div class="thread">
<input type="checkbox" data-conv="${esc(t.conv)}"${t.include ? ' checked' : ''} aria-label="Counts as a role opportunity">
<div><div class="meta">${esc(monthDay(localParts(t.date, S.answers.tz)))} · ${esc(t.from || 'Unknown')}${t.position ? ` · ${esc(t.position)}` : ''}${t.flag.pitch ? ' <span class="tag red">looks like a pitch</span>' : ''}${t.flag.role ? ' <span class="tag gold">mentions a role</span>' : ''}</div>
<div class="snip">${esc(snippet(t.text || t.subject, 220))}</div></div>
<select data-kind="${esc(t.conv)}"><option value="recruiter"${t.kind === 'recruiter' ? ' selected' : ''}>Recruiter</option><option value="hm"${t.kind === 'hm' ? ' selected' : ''}>Hiring manager / founder</option></select>
</div></div>`).join('') : '<p class="muted">No flagged threads. Show all to pick by hand.</p>'}</div>`;
}
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.conv !== undefined || el.dataset.kind !== undefined) {
    const conv = el.dataset.conv ?? el.dataset.kind;
    const d = D();
    const t = d.inbox.find(x => x.conv === conv);
    const cur = S.answers.inbox[conv] || { include: t.include, kind: t.kind };
    if (el.dataset.conv !== undefined) cur.include = el.checked; else cur.kind = el.value;
    S.answers.inbox[conv] = cur;
    changed();
    el.closest('.item')?.classList.toggle('off', !cur.include);
    const d2 = D();
    const sum = $('[data-inboxsum]');
    if (sum) sum.innerHTML = `<b>${d2.inboxCount}</b> selected · ${d2.recruiters} from recruiters · ${d2.hm} from hiring managers or founders`;
    renderDesk(); renderRange();
  } else if (el.dataset.inboxall !== undefined) {
    $('#pInbox').dataset.all = el.checked ? '1' : '0';
    renderInbox();
  }
});

function renderPush() {
  const el = $('#pPush');
  const d = D();
  const showAll = el.dataset.all === '1';
  const chosen = c => (S.answers.pushback ? !!S.answers.pushback[commentKey(c)] : c.suggested);
  const cands = showAll ? d.pushbackAll : d.pushbackAll.filter(c => c.score >= 2 || chosen(c));
  el.innerHTML = `<p class="hint">Comments in ${S.answers.year} that read like disagreement. Confirm the real ones; the count can back a role on My Range. Or type a count, which is then shown as approximate.</p>
<div class="grid3">${field('pushbackCount', 'Count by hand (optional)', { numeric: true })}<p data-pushsum style="align-self:end">${d.pushback.approx ? 'About ' : ''}<b>${d.pushback.count}</b> pushback ${d.pushback.count === 1 ? 'comment' : 'comments'}</p></div>
<label><input type="checkbox" data-pushall${showAll ? ' checked' : ''}> Show all ${d.pushbackAll.length} comments from ${S.answers.year} (not just flagged)</label>
<div class="list" style="margin-top:10px">${cands.slice(0, 400).map(c => {
    const on = S.answers.pushback ? !!S.answers.pushback[commentKey(c)] : c.suggested;
    return `<div class="item${on ? '' : ' off'}"><label style="font-weight:400;color:var(--text)"><input type="checkbox" data-push="${esc(commentKey(c))}"${on ? ' checked' : ''}><span class="meta">${esc(monthDay(localParts(c.date, S.answers.tz)))}</span></label><div class="snip">${esc(snippet(c.message, 240))}</div></div>`;
  }).join('') || '<p class="muted">No likely pushback comments found. Show all to pick by hand.</p>'}</div>`;
}
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.pushall !== undefined) { $('#pPush').dataset.all = el.checked ? '1' : '0'; renderPush(); return; }
  if (el.dataset.push === undefined) return;
  if (!S.answers.pushback) {
    S.answers.pushback = {};
    for (const c of D().pushbackAll) if (c.suggested) S.answers.pushback[commentKey(c)] = true;
  }
  if (el.checked) S.answers.pushback[el.dataset.push] = true; else delete S.answers.pushback[el.dataset.push];
  el.closest('.item')?.classList.toggle('off', !el.checked);
  changed();
  const d = D();
  const sum = $('[data-pushsum]');
  if (sum) sum.innerHTML = `${d.pushback.approx ? 'About ' : ''}<b>${d.pushback.count}</b> pushback ${d.pushback.count === 1 ? 'comment' : 'comments'}`;
  renderDesk(); renderRange();
});

function optionList(options, selected, { allowFact = false } = {}) {
  const groups = {};
  for (const o of options) (groups[o.source] = groups[o.source] || []).push(o);
  return `<option value="">${allowFact ? 'A stated fact (type it below)' : 'Pick a stat'}</option>` + Object.entries(groups).map(([src, list]) =>
    `<optgroup label="${esc(SOURCES[src] || src)}">${list.map(o => `<option value="${esc(o.id)}"${o.id === selected ? ' selected' : ''}>${esc(o.text)}</option>`).join('')}</optgroup>`).join('');
}

function issuesHtml(issues, okText) {
  if (!issues.length) return `<ul class="issues ok"><li>✓ ${okText}</li></ul>`;
  return `<ul class="issues">${issues.map(x => `<li>${x.i >= 0 ? `#${x.i + 1}: ` : ''}${esc(x.msg)}</li>`).join('')}</ul>`;
}

function renderDesk() {
  const el = $('#pDesk');
  if (!el) return;
  const a = S.answers;
  const d = D();
  const options = statOptions(S.stats, a, d);
  const peak = S.stats.posts.peak;
  const objs = a.desk.objects;
  el.innerHTML = `<p class="hint">Three to five objects on your desk. Each one needs its own reason, backed by a stat or a fact you state. Your posts peak around ${peak ? esc(hourLabel(peak.start)) : '—'}.</p>
<div class="grid3">${field('desk.time', 'Time', { placeholder: peak ? hourLabel(peak.start) : '9 AM' })}${field('desk.place', 'Place', { placeholder: 'Desk' })}</div>
<div class="list" style="margin-top:12px">${objs.map((o, i) => `<div class="item">
<div class="deskobj">
<div class="icon"><svg viewBox="0 0 110 110" aria-hidden="true">${(DESK_ICONS[o.icon] || DESK_ICONS.sparkle).svg('ui')}</svg></div>
<label>Icon<select data-dicon="${i}">${DESK_ICON_NAMES.map(n => `<option value="${n}"${n === (o.icon || 'sparkle') ? ' selected' : ''}>${esc(DESK_ICONS[n].label)}</option>`).join('')}</select></label>
${field(`desk.objects.${i}.object`, 'Object', { placeholder: 'A coffee cup' })}
</div>
<div class="grid2" style="margin-top:8px">
<label>Evidence<select data-dstat="${i}">${optionList(options, o.stat, { allowFact: true })}</select></label>
${field(`desk.objects.${i}.because`, 'Because', { placeholder: 'Mornings are when I post' })}
</div>
${o.stat ? '' : field(`desk.objects.${i}.fact`, 'Stated fact', { placeholder: 'e.g. I spoke at three events this year' })}
<div class="row end"><button type="button" class="x" data-ddel="${i}">Remove</button></div>
</div>`).join('')}</div>
${objs.length < 5 ? '<div class="row start"><button type="button" class="btn small" data-dadd>Add object</button></div>' : ''}
<div data-deskissues>${issuesHtml(deskIssues(a.desk, options), 'Every object has its own evidence.')}</div>`;
}
document.addEventListener('change', e => {
  const el = e.target;
  const objs = S.answers.desk.objects;
  if (el.dataset.dicon !== undefined) { objs[+el.dataset.dicon].icon = el.value; changed(); renderDesk(); }
  else if (el.dataset.dstat !== undefined) { objs[+el.dataset.dstat].stat = el.value; changed(); renderDesk(); }
});
document.addEventListener('click', e => {
  const el = e.target.closest('button');
  if (!el) return;
  const objs = S.answers.desk.objects;
  if (el.dataset.dadd !== undefined) { objs.push({ icon: 'sparkle', object: '', because: '', stat: '', fact: '' }); }
  else if (el.dataset.ddel !== undefined) { objs.splice(+el.dataset.ddel, 1); }
  else return;
  changed(); renderDesk();
});

function renderRange() {
  const el = $('#pRange');
  if (!el) return;
  const a = S.answers;
  const d = D();
  const options = statOptions(S.stats, a, d);
  const sugg = rangeSuggestions(options, S.stats).map(id => options.find(o => o.id === id)).filter(Boolean);
  const roles = a.range.roles;
  const used = new Set(roles.map(r => (options.find(o => o.id === r.stat) || {}).source).filter(Boolean));
  el.innerHTML = `<p class="hint">Four roles that show different sides of you, each tied to a different stat, using at least three data sources. Suggested stats: ${sugg.map(o => esc(o.text)).join(' · ') || 'none yet'}.</p>
<div class="list">${roles.map((r, i) => `<div class="item"><div class="role">
${field(`range.roles.${i}.name`, `Role ${i + 1}`, { placeholder: ['Builder', 'Skeptic', 'Teacher', 'Cheerleader'][i] })}
<label>Stat<select data-rstat="${i}">${optionList(options, r.stat)}</select></label>
</div></div>`).join('')}</div>
<p class="small muted">Sources used: ${[...used].map(s => esc(SOURCES[s] || s)).join(', ') || 'none'}</p>
<div data-rangeissues>${issuesHtml(rangeIssues(a.range, options), 'Four roles, four stats, three or more sources.')}</div>`;
}
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.rstat === undefined) return;
  S.answers.range.roles[+el.dataset.rstat].stat = el.value;
  changed(); renderRange();
});

function checkList(name, items, chosen, max) {
  return `<div class="checks">${items.map(x => `<label><input type="checkbox" data-pick="${name}" value="${esc(x)}"${chosen.includes(x) ? ' checked' : ''}> ${esc(x)}</label>`).join('')}</div>${max ? `<p class="small muted">Pick up to ${max}.</p>` : ''}`;
}

function renderAlter() {
  const el = $('#pAlter');
  const ae = S.stats.alter;
  if (!S.stats.has.adTargeting) { el.innerHTML = '<p class="muted">No Ad_Targeting.csv in this export, so this slide is skipped.</p>'; return; }
  const a = S.answers.alter;
  el.innerHTML = `<p class="hint">What LinkedIn's ad system infers about you. Pick the funniest few; they go on the slide as LinkedIn wrote them.</p>
<p>Gender: <b>${esc(ae.gender || '—')}</b> · Age: <b>${esc(ae.age || '—')}</b> · Graduation year: <b>${esc(ae.gradYear || '—')}</b> · Experience: <b>${esc(ae.experience || '—')}</b></p>
<h4>Skills</h4>${checkList('skills', ae.skills, a.skills, 3)}
<h4>Interests</h4>${checkList('interests', ae.interests, a.interests, 3)}
<h4>Also (traits and audience segments)</h4>${checkList('also', [...ae.traits, ...ae.segments], a.also, 3)}`;
}
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.pick === undefined) return;
  const key = el.dataset.pick;
  const target = ['skills', 'interests', 'also'].includes(key) ? S.answers.alter : null;
  if (target) {
    const list = new Set(target[key]);
    if (el.checked) { if (list.size >= 3) { el.checked = false; return; } list.add(el.value); } else list.delete(el.value);
    target[key] = [...list];
  } else if (key === 'labels') {
    const cur = new Set(S.answers.labels || S.stats.labels);
    if (el.checked) cur.add(el.value); else cur.delete(el.value);
    S.answers.labels = S.stats.labels.filter(l => cur.has(l));
  } else if (key === 'rtopics' || key === 'rmatches') {
    const prop = key === 'rtopics' ? 'topics' : 'matches';
    const all = key === 'rtopics' ? S.stats.ratings.topics.map(t => t.topic) : S.stats.ratings.matches;
    const cur = new Set(S.answers.ratings[prop] || (key === 'rtopics' ? all : all.slice(0, 3)));
    if (el.checked) cur.add(el.value); else cur.delete(el.value);
    S.answers.ratings[prop] = all.filter(x => cur.has(x));
  }
  changed();
});

function renderLabels() {
  const el = $('#pLabels');
  const st = S.stats;
  const r = st.ratings;
  const chosenTopics = S.answers.ratings.topics || r.topics.map(t => t.topic);
  const chosenMatches = S.answers.ratings.matches || r.matches.slice(0, 3);
  el.innerHTML = `
<h4>Labels <span class="muted small">(inferences LinkedIn set to true)</span></h4>
${st.labels.length ? checkList('labels', st.labels, S.answers.labels || st.labels) : '<p class="muted">None in this export.</p>'}
<h4>Ratings <span class="muted small">(knowledge scores)</span></h4>
${r.max != null ? `<p>Highest knowledge score: <b>${r.max}/${r.outOf}</b>. It's one of five categories, so check which one before you name it:</p>
<div class="checks">${r.topics.map(t => `<label><input type="checkbox" data-pick="rtopics" value="${esc(t.topic)}"${chosenTopics.includes(t.topic) ? ' checked' : ''}> ${esc(t.topic)} <span class="muted small">(${esc(t.categories.join(', '))})</span></label>`).join('')}</div>
<label style="margin-top:8px"><input type="checkbox" data-check="ratings.nameCategory"${S.answers.ratings.nameCategory ? ' checked' : ''}> Name the category on the slide</label>`
    : '<p class="muted">No Inferred Credibility Scores.csv found. Newer exports sometimes drop it; add an older export in step 1 to use it.</p>'}
${r.matches.length ? `<h4>High topic matches</h4>${checkList('rmatches', r.matches, chosenMatches)}` : ''}`;
}

function liveRefresh() {
  if (S.step !== 3) return;
  const a = S.answers;
  const options = statOptions(S.stats, a, D());
  const di = $('[data-deskissues]');
  if (di) di.innerHTML = issuesHtml(deskIssues(a.desk, options), 'Every object has its own evidence.');
  const ri = $('[data-rangeissues]');
  if (ri) ri.innerHTML = issuesHtml(rangeIssues(a.range, options), 'Four roles, four stats, three or more sources.');
}

/* ---------- step 4: approve copy ---------- */

function renderCopy() {
  const deck = buildDeck(S.stats, S.answers);
  const defaults = defaultCopy(S.stats, S.answers, deck.derived);
  const edits = S.answers.copy || {};
  const deskN = Math.min(5, S.answers.desk.objects.length);
  const fieldsFor = s => (FIELDS[s.id] || []).filter(([k]) => {
    if (s.id === 'desk') { const m = k.match(/^o(\d)/); return !m || +m[1] < deskN; }
    return true;
  });
  $('#step4').innerHTML = `
<h2>Approve the copy</h2>
<p class="hint">Every word that will appear on your slides, as plain text. Edit anything. Press Enter in a field for a line break; wrap a phrase in *stars* to highlight it. Numbers come from your data and step 2. Keep jokes about the process or yourself, never at a company's or person's expense.</p>
<p><b>${deck.included.length}</b> slides will render${deck.slides.length - deck.included.length ? `; ${deck.slides.length - deck.included.length} skipped for missing inputs` : ''}.</p>
${deck.slides.map(s => `<div class="card copyslide${s.include ? '' : ' skipped'}">
<header><h3>${esc(s.id === 'summary' ? `${possessive(S.answers.firstName || S.stats.firstName)} ${S.answers.year}` : s.id === 'cover' ? `${possessive(S.answers.firstName || S.stats.firstName)} ${S.answers.year}, wrapped.` : s.title)}</h3>
${s.include ? `<span class="tag ok">Slide ${String(s.n).padStart(2, '0')} / ${String(s.total).padStart(2, '0')}</span>` : `<span class="tag red">Skipped: needs ${esc(s.missing.join('; '))}</span>`}</header>
${fieldsFor(s).map(([k, labelText, kind]) => {
    const val = s.copy[k] ?? '';
    const edited = edits[s.id] && typeof edits[s.id][k] === 'string' && edits[s.id][k] !== (defaults[s.id] || {})[k];
    const ph = PLACEHOLDERS[`${s.id}.${k}`] || '';
    const rows = Math.min(6, Math.max(kind === 'line' ? 1 : 2, String(val).split('\n').length));
    return `<div class="field"><label>${esc(labelText)}${edited ? `<button type="button" class="link reset" data-reset="${s.id}.${k}">reset</button>` : ''}
${kind === 'line' ? `<input type="text" data-copy="${s.id}.${k}" value="${esc(val)}" placeholder="${esc(ph)}">` : `<textarea data-copy="${s.id}.${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(val)}</textarea>`}</label></div>`;
  }).join('')}
</div>`).join('')}
<div class="row end"><button type="button" class="btn primary" id="approve">Approve copy and make the slides</button></div>`;
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.copy === undefined) return;
  const [id, k] = el.dataset.copy.split('.');
  S.answers.copy[id] = S.answers.copy[id] || {};
  S.answers.copy[id][k] = el.value;
  changed();
});
document.addEventListener('click', e => {
  const el = e.target.closest('button');
  if (!el) return;
  if (el.dataset.reset) {
    const [id, k] = el.dataset.reset.split('.');
    if (S.answers.copy[id]) delete S.answers.copy[id][k];
    changed(); renderCopy();
  } else if (el.id === 'approve') {
    S.answers.approved = true;
    changed({ keepApproval: true });
    go(5);
  }
});

/* ---------- step 5: slides and PDF ---------- */

let rendered = [];

async function renderSlides() {
  const deck = buildDeck(S.stats, S.answers);
  const el = $('#step5');
  el.innerHTML = `<h2>Your slides</h2>
<p class="hint">${deck.included.length} slides at 1080 × 1350. Click a slide to see it larger. The PDF has one page per slide, ready to post as a LinkedIn document.</p>
<div class="row start"><button type="button" class="btn primary" id="download">Download PDF</button><button type="button" class="btn ghost" data-go="4">Edit copy</button></div>
<div class="progress" id="prog" hidden><div></div></div>
<p id="warn" class="error" hidden></p>
<div class="previews" id="previews"></div>`;
  await fontsReady();
  const box = $('#previews');
  rendered = [];
  for (const s of deck.included) {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="thumb"></div><p class="thumbcap">${String(s.n).padStart(2, '0')} · ${esc(s.title)}</p>`;
    box.appendChild(wrap);
    const thumb = wrap.firstChild;
    thumb.innerHTML = renderSlide(s, { year: S.answers.year, n: s.n, total: s.total });
    const slide = thumb.firstElementChild;
    rendered.push({ s, slide, thumb, cap: wrap.lastChild });
  }
  const fit = () => rendered.forEach(r => { r.slide.style.transform = `scale(${r.thumb.clientWidth / 1080})`; });
  fit();
  new ResizeObserver(fit).observe(box);
  const warn = [];
  for (const r of rendered) {
    const res = layout(r.slide);
    if (res.overflow) {
      r.thumb.classList.add('warn');
      r.cap.classList.add('warn');
      r.cap.textContent += ' · copy too long to fit';
      warn.push(String(r.s.n).padStart(2, '0'));
    }
  }
  const w = $('#warn');
  if (warn.length) { w.textContent = `Slide ${warn.join(', ')}: the copy is too long to fit above the decor at the smallest allowed size. Shorten it in step 4.`; w.hidden = false; }
}

document.addEventListener('click', async e => {
  const thumb = e.target.closest('.thumb');
  if (thumb) {
    const r = rendered.find(x => x.thumb === thumb);
    if (!r) return;
    const ov = document.createElement('div');
    ov.className = 'zoom';
    const k = Math.min((innerWidth - 40) / 1080, (innerHeight - 40) / 1350);
    ov.innerHTML = `<div class="frame" style="width:${1080 * k}px;height:${1350 * k}px"></div>`;
    const clone = r.slide.cloneNode(true);
    clone.style.transform = `scale(${k})`;
    ov.firstChild.appendChild(clone);
    ov.addEventListener('click', () => ov.remove());
    document.addEventListener('keydown', function esc_(ev) { if (ev.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', esc_); } });
    document.body.appendChild(ov);
    return;
  }
  const b = e.target.closest('#download');
  if (!b) return;
  b.disabled = true;
  const prog = $('#prog');
  prog.hidden = false;
  try {
    const blob = await slidesToPdf(rendered.map(r => r.slide), {
      onProgress: (i, n) => { prog.firstChild.style.width = `${Math.round(100 * i / n)}%`; },
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkedin-wrapped-${S.answers.year}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    const w = $('#warn');
    w.textContent = `Couldn't make the PDF: ${err.message || err}`;
    w.hidden = false;
  } finally {
    b.disabled = false;
    setTimeout(() => { prog.hidden = true; }, 800);
  }
});

updateNav();
