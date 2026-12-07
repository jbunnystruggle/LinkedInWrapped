// Folk Charm slide templates, ported from the approved carousel design. Each returns the HTML for one
// 1080×1350 slide from its copy and data. Pure string building: all user and export text is escaped.
// Body sizes use calc(Npx * var(--z)) so render.js can rebalance a slide by changing --z.

import { DECOR } from './decor.js';
import { DESK_ICONS, RANGE_ICONS } from './icons.js';
import { fmt } from './deck.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Escaped text with line breaks, and *stars* as a gold bold highlight. */
export function rich(s, hl = 'font-weight:700;color:#e9c46a') {
  return esc(s).replace(/\*([^*\n]+)\*/g, `<span style="${hl}">$1</span>`).replace(/\r?\n/g, '<br>');
}
const lines = s => String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const has = s => !!(s && String(s).trim());
const z = n => `calc(${n}px * var(--z))`;
/** Shrikhand never goes below 32px (STYLE.md), however far a slide is scaled down. */
const zs = n => `max(32px, calc(${n}px * var(--z)))`;
const pad2 = n => String(n).padStart(2, '0');

const GOLD = '#e9c46a', PINK = '#f4a6b8', RED = '#f0604a', BLUE = '#8aa6f2', WHITE = '#fff6ee', BODY = '#f6ede6';
/** Multi-color sets never use gold (STYLE.md). */
export const SET_COLORS = [PINK, RED, BLUE, WHITE];
const SHR = "font-family:Shrikhand,serif;font-weight:400";

/** Big-number size that keeps the number inside the 860px column. */
export function bigSize(text, max, min = 120) {
  const t = String(text);
  const units = [...t].reduce((n, ch) => n + (/[\d]/.test(ch) ? 0.66 : /[,.]/.test(ch) ? 0.3 : /\s/.test(ch) ? 0.3 : 0.62), 0);
  return Math.max(min, Math.min(max, Math.floor(820 / Math.max(units, 1))));
}

const eyebrow = (ctx) => `<p class="eyebrow">LINKEDIN ${esc(ctx.year)} WRAPPED · ${pad2(ctx.n)} / ${pad2(ctx.total)}</p>`;
const label = (text, mb = 0, size = 64, extra = '') => `<h1 class="label" style="margin:0 0 ${mb}px;font-size:${size}px;${extra}">${esc(text)}</h1>`;
const punch = (text, { color = PINK, size = 44, mt = 0, mb = 0, ls = '0.03em' } = {}) =>
  has(text) ? `<p class="punch" style="margin:${z(mt)} 0 ${z(mb)};${SHR};font-size:${zs(size)};line-height:1.2;letter-spacing:${ls};color:${color};text-wrap:balance">${rich(text)}</p>` : '';
const sparkle = `<svg aria-hidden="true" viewBox="-16 -16 32 32" style="flex:none;width:${z(30)};height:${z(30)}"><path d="M0-16C1.5-5 5-1.5 16 0C5 1.5 1.5 5 0 16C-1.5 5-5 1.5-16 0C-5-1.5-1.5-5 0-16Z" fill="${GOLD}"/></svg>`;
const heartPath = 'M0 18C-10 11-16 5-16-2C-16-8-11-12-6-12C-3-12-1-10 0-7C1-10 3-12 6-12C11-12 16-8 16-2C16 5 10 11 0 18Z';
const stat = (value, text, color, size = 72) =>
  `<div><p style="${SHR};font-size:${zs(size)};line-height:1;color:${color}">${esc(value)}</p><p style="margin:${z(4)} 0 0;font-size:${z(30)};line-height:1.3;font-weight:700">${esc(text)}</p></div>`;
/** "84px callout, or the number's size when it is one short word" (STYLE.md). */
const callout = (text, size, color, mb) => {
  const oneWord = !/\s/.test(text.trim()) && text.trim().length <= 8;
  return `<p class="callout" style="margin:0 0 ${z(mb)};${SHR};font-size:${zs(oneWord ? size : 84)};line-height:${oneWord ? 1 : 1.05};letter-spacing:0.02em;color:${color};text-wrap:balance">${rich(text)}</p>`;
};

/* ---------- slides ---------- */

const T = {};

T.cover = (s) => {
  const c = s.copy;
  return `<div class="col" style="padding-top:150px">
<h1 class="title" data-maxlines="3" style="margin:0 0 28px;${SHR};font-size:120px;line-height:1.05;color:${PINK};max-width:860px"><span style="color:${GOLD}">${esc(c.name)}'s</span> ${esc(s.data.year)}, wrapped.</h1>
${has(c.subtitle) ? `<p style="margin:0 0 ${z(24)};font-size:${z(38)};line-height:1.3;font-weight:700">${rich(c.subtitle)}</p>` : ''}
${has(c.tagline) ? `<p style="${SHR};font-size:${zs(96)};line-height:1.1;color:${RED};text-wrap:balance">${rich(c.tagline)}</p>` : ''}
</div>`;
};

T.posts = (s, ctx) => {
  const c = s.copy;
  const items = lines(c.list);
  const n = fmt(s.data.count);
  return `<div class="col">${eyebrow(ctx)}${label('My Posts')}
<div class="body">
<p style="margin:0 0 ${z(12)};${SHR};font-size:${zs(bigSize(n, 300))};line-height:1;color:${GOLD}">${n}</p>
${has(c.compare) ? `<p style="margin:0 0 ${z(44)};font-size:${z(40)};line-height:1.3;font-weight:700">${rich(c.compare)}</p>` : ''}
${punch(c.punchline, { size: 56, mb: 24 })}
${items.length && has(c.listIntro) ? `<p style="margin:0 0 ${z(20)};font-size:${z(38)};line-height:1.3">${rich(c.listIntro)}</p>` : ''}
${items.length ? `<div style="display:flex;flex-direction:column;gap:${z(12)}">${items.map((it, i) => `<div style="display:flex;align-items:center;gap:${z(18)}">${sparkle}<p style="${SHR};font-size:${zs(44)};line-height:1.2;letter-spacing:0.03em;color:${SET_COLORS[i % 4]}">${rich(it)}</p></div>`).join('')}</div>` : ''}
</div></div>`;
};

T.topics = (s, ctx) => {
  const c = s.copy;
  const rows = s.data.rows;
  return `<div class="col">${eyebrow(ctx)}${label('My Topics', 28)}
<div class="body">
${has(c.intro) ? `<p style="margin:0 0 ${z(32)};font-size:${z(32)};line-height:1.35">${rich(c.intro)}</p>` : ''}
<div style="display:flex;flex-direction:column;gap:${z(6)}">
${rows.map((r, i) => `<div style="display:flex;align-items:baseline;gap:${z(24)};padding:${z(12)} 0;${i < rows.length - 1 ? 'border-bottom:3px dotted #6b5a3a' : ''}">
<span style="flex:none;width:${z(64)};${SHR};font-size:${zs(44)};letter-spacing:0.03em;color:${GOLD}">${i + 1}.</span>
<span style="flex:1;min-width:0;font-size:${z(40)};font-weight:700;line-height:1.2">${esc(r.name)}</span>
<span style="${SHR};font-size:${zs(52)};color:${PINK}">${r.approx ? '~' : ''}${fmt(r.count)}</span>
</div>`).join('')}
</div>
${has(c.rhythm) || has(c.weekend) || has(c.weekendLine) ? `<p style="margin:${z(36)} 0 0;font-size:${z(30)};line-height:1.4">${[
    has(c.rhythm) ? rich(c.rhythm) : '',
    has(c.weekend) ? `<span style="${SHR};font-size:${zs(34)};letter-spacing:0.04em;color:${RED}">${rich(c.weekend)}</span>` : '',
    has(c.weekendLine) ? rich(c.weekendLine) : '',
  ].filter(Boolean).join('<br>')}</p>` : ''}
</div></div>`;
};

T.topPosts = (s, ctx) => {
  const c = s.copy, d = s.data;
  const card = (rank, title, imp, line) => `<div class="tile" style="display:flex;gap:${z(32)};align-items:flex-start;border:4px dotted ${GOLD};border-radius:${z(28)};padding:${z(44)}">
<span style="flex:none;width:${z(140)};${SHR};font-size:${zs(100)};line-height:1;color:${PINK}">#${rank}</span>
<div style="display:flex;flex-direction:column;gap:${z(12)};min-width:0">
<p style="font-size:${z(38)};line-height:1.25;font-weight:700">${rich(title)}</p>
<p style="font-size:${z(34)};line-height:1.35">${fmt(imp)} impressions.</p>
${punch(line, { color: RED })}
</div></div>`;
  return `<div class="col">${eyebrow(ctx)}${label('My Top Posts', 24)}
<div class="body">
${has(c.teaser) ? `<p style="margin:0 0 ${z(48)};${SHR};font-size:${zs(54)};line-height:1.15;letter-spacing:0.02em;color:${GOLD};text-wrap:balance">${rich(c.teaser)}</p>` : ''}
<div style="display:flex;flex-direction:column;gap:${z(36)}">
${d.has3 && has(c.t3title) ? card(3, c.t3title, d.t3imp, c.t3line) : ''}
${card(2, c.t2title, d.t2imp, c.t2line)}
</div></div></div>`;
};

T.topPost = (s, ctx) => {
  const c = s.copy, d = s.data;
  const q = `<span style="${SHR};font-size:${zs(66)};color:${PINK}">`;
  return `<div class="col">${eyebrow(ctx)}${label('My #1 Post', 36)}
<div class="body">
<p style="margin:0 0 ${z(48)};font-size:${z(66)};line-height:1.12;font-weight:700;letter-spacing:-0.01em;text-wrap:balance">${q}“</span>${rich(c.quote)}${q}”</span></p>
${has(c.date) ? `<p style="margin:0 0 ${z(12)};font-size:${z(34)};line-height:1.35;font-weight:700">${rich(c.date)}</p>` : ''}
<div style="display:flex;gap:${z(72)};margin:0 0 ${z(36)}">
${stat(fmt(d.impressions), 'impressions', GOLD, 96)}
${d.engagements != null ? stat(fmt(d.engagements), 'engagements', GOLD, 96) : ''}
</div>
${has(c.nextDay) ? `<p style="margin:0 0 ${z(40)};font-size:${z(34)};line-height:1.35;max-width:75%">${rich(c.nextDay)}</p>` : ''}
${punch(c.punchline, { color: RED })}
</div></div>`;
};

T.reach = (s, ctx) => {
  const c = s.copy;
  const n = fmt(s.data.reached);
  const size = bigSize(n, 210);
  return `<div class="col">${eyebrow(ctx)}${label('My Reach')}
<div class="body">
<p style="${SHR};font-size:${zs(size)};line-height:1;color:${GOLD}">${n}</p>
${has(c.callout) ? callout(c.callout, size, GOLD, 16) : ''}
${has(c.sentence) || has(c.aside) ? `<p style="margin:0 0 ${z(8)};font-size:${z(36)};line-height:1.35">${rich(c.sentence)}${has(c.aside) ? ` <span style="${SHR};font-size:${zs(36)};letter-spacing:0.04em;color:${RED}">${rich(c.aside)}</span>` : ''}</p>` : ''}
${has(c.followers) ? `<p style="margin:${z(8)} 0 0;font-size:${z(34)};line-height:1.35;font-weight:700">${rich(c.followers)}</p>` : ''}
</div></div>`;
};

const DESK_COLORS = [RED, BLUE, PINK, WHITE, BLUE];

T.desk = (s, ctx, p) => {
  const c = s.copy;
  const rows = s.data.icons.map((icon, i) => ({ icon: DESK_ICONS[icon] || DESK_ICONS.sparkle, title: c[`o${i}`], line: c[`o${i}line`] })).filter(r => has(r.title));
  return `<div class="col">${eyebrow(ctx)}${label(`My ${(c.place || 'Desk').trim()} at ${(c.time || '').trim()}`, 44)}
<div class="body" style="display:flex;flex-direction:column;gap:${z(50)}">
${rows.map((r, i) => `<div style="display:flex;gap:${z(32)};align-items:center">
<svg role="img" aria-label="${esc(r.icon.label)}" viewBox="0 0 110 110" style="flex:none;width:${z(110)};height:${z(110)}">${r.icon.svg(`${p}d${i}`)}</svg>
<div style="flex:1;min-width:0">
<p style="margin:0 0 ${z(4)};${SHR};font-size:${zs(44)};line-height:1.1;letter-spacing:0.03em;color:${DESK_COLORS[i]}">${rich(r.title)}</p>
${has(r.line) ? `<p style="font-size:${z(30)};line-height:1.35">${rich(r.line)}</p>` : ''}
</div></div>`).join('')}
</div></div>`;
};

/** Role names use the multi-color set; the same order is reused on the summary slide. */
export const ROLE_COLORS = [WHITE, RED, BLUE, PINK];

T.range = (s, ctx, p) => {
  const c = s.copy;
  return `<div class="col">${eyebrow(ctx)}${label('My Range', 52, 100)}
<div class="body">
<div style="display:flex;flex-direction:column;gap:${z(34)}">
${[0, 1, 2, 3].map(i => `<div style="display:flex;gap:${z(32)};align-items:flex-start">
<svg role="img" aria-label="${esc(RANGE_ICONS[i].label)}" viewBox="0 0 120 120" style="flex:none;width:${z(120)};height:${z(120)}">${RANGE_ICONS[i].svg(`${p}r${i}`)}</svg>
<div style="flex:1;min-width:0">
<p style="margin:0 0 ${z(6)};${SHR};font-size:${zs(50)};line-height:1.1;letter-spacing:0.06em;color:${ROLE_COLORS[i]}">${rich(c[`r${i}`])}</p>
${has(c[`r${i}line`]) ? `<p style="font-size:${z(30)};line-height:1.35">${rich(c[`r${i}line`])}</p>` : ''}
</div></div>`).join('')}
</div>
${punch(c.closing, { color: GOLD, size: 56, mt: 44, ls: '0.05em' })}
</div></div>`;
};

T.network = (s, ctx) => {
  const c = s.copy, d = s.data;
  const n = fmt(d.count);
  const size = bigSize(n, 240);
  return `<div class="col">${eyebrow(ctx)}${label('My Network')}
<div class="body">
<p style="${SHR};font-size:${zs(size)};line-height:1;color:${GOLD}">${n}</p>
${has(c.callout) ? callout(c.callout, size, GOLD, 52) : ''}
${d.buckets.length ? `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${z(36)} ${z(48)}">
${d.buckets.map((b, i) => stat(fmt(b.n), b.n === 1 ? b.one : b.many, SET_COLORS[i % 4])).join('')}
</div>` : ''}
</div></div>`;
};

T.inbox = (s, ctx) => {
  const c = s.copy, d = s.data;
  const n = fmt(d.count);
  const size = bigSize(n, 240);
  const split = [];
  if (d.recruiters) split.push(stat(fmt(d.recruiters), d.recruiters === 1 ? 'recruiter' : 'recruiters', PINK));
  if (d.hm) split.push(stat(fmt(d.hm), d.hm === 1 ? 'founder or hiring manager' : 'founders or hiring managers', BLUE));
  return `<div class="col">${eyebrow(ctx)}${label('My Inbox')}
<div class="body">
<p style="${SHR};font-size:${zs(size)};line-height:1;color:${RED}">${n}</p>
${has(c.callout) ? callout(c.callout, size, RED, 44) : ''}
${split.length ? `<div style="display:flex;gap:${z(72)};margin:0 0 ${z(40)}">${split.join('')}</div>` : ''}
${has(c.rangeLine) ? `<p style="margin:0 0 ${z(40)};font-size:${z(32)};line-height:1.4"><span style="font-weight:700;color:${GOLD}">The range:</span> ${rich(c.rangeLine)}</p>` : ''}
${punch(c.punchline)}
</div></div>`;
};

/** A row of hearts, `filled` of `total` filled red; the rest outlined gold. Null when too many to draw. */
export function heartsGrid(total, filled, p) {
  if (!total || total > 80) return '';
  const perRow = total <= 16 ? 8 : total <= 30 ? 10 : total <= 48 ? 12 : 16;
  const gap = Math.floor(688 / perRow);
  const scale = +(gap / 43).toFixed(2);
  const rowH = Math.round(74 * gap / 86);
  const rows = Math.ceil(total / perRow);
  const w = perRow * gap, hgt = rows * rowH + 4;
  const id = `${p}jh`;
  const pos = i => `translate(${Math.round(gap / 2 + (i % perRow) * gap)} ${Math.round(38 * gap / 86 + Math.floor(i / perRow) * rowH)}) scale(${scale})`;
  const all = Array.from({ length: total }, (_, i) => i);
  return `<svg role="img" aria-label="${total} hearts, ${filled} of them filled" viewBox="0 0 ${w} ${hgt}" style="width:${z(w)};height:${z(hgt)};margin:0 0 ${z(64)};flex:none">
<defs><path id="${id}" d="${heartPath}"/></defs>
<g fill="#e5432f">${all.filter(i => i < filled).map(i => `<use href="#${id}" transform="${pos(i)}"/>`).join('')}</g>
<g fill="none" stroke="${GOLD}" stroke-width="1.5">${all.filter(i => i >= filled).map(i => `<use href="#${id}" transform="${pos(i)}"/>`).join('')}</g>
</svg>`;
}

T.jobSearch = (s, ctx, p) => {
  const c = s.copy, d = s.data;
  const big = `${fmt(d.interviewed)} of ${fmt(d.applied)}`;
  return `<div class="col">${eyebrow(ctx)}${label('My Job Search')}
<div class="body">
<p style="margin:0 0 ${z(12)};${SHR};font-size:${zs(bigSize(big, 160))};line-height:1.1;color:${GOLD}">${big}</p>
${has(c.sentence) ? `<p style="margin:0 0 ${z(24)};font-size:${z(36)};line-height:1.35;font-weight:700">${rich(c.sentence)}</p>` : ''}
${heartsGrid(d.applied, Math.min(d.interviewed, d.applied), p)}
${has(c.interviewsLine) ? `<p style="margin:0 0 ${z(14)};font-size:${z(32)};line-height:1.35">${rich(c.interviewsLine)}</p>` : ''}
${has(c.walkedLine) ? `<p style="margin:0 0 ${z(28)};font-size:${z(32)};line-height:1.35">${rich(c.walkedLine)}</p>` : ''}
${punch(c.closing, { color: GOLD, size: 42, ls: '0.03em' })}
</div></div>`;
};

T.alterEgo = (s, ctx) => {
  const c = s.copy;
  const row = (lead, text) => (has(text) ? `<p style="font-size:${z(32)};line-height:1.35"><span style="font-weight:700;color:${GOLD}">${lead}</span> ${rich(text)}</p>` : '');
  const rows = [row('Skills:', c.skills), row('Interests:', c.interests), row('Also:', c.also)].filter(Boolean);
  return `<div class="col">${eyebrow(ctx)}${label(c.label || 'According to LinkedIn I\'m', 12, 64, 'text-wrap:balance')}
<div class="body">
<p style="margin:0 0 ${z(32)};${SHR};font-size:${zs(120)};line-height:1.05;color:${GOLD}">${rich(c.big)}</p>
${rows.length ? `<div style="display:flex;flex-direction:column;gap:${z(14)};margin:0 0 ${z(has(c.facts) ? 32 : 64)}">${rows.join('')}</div>` : ''}
${has(c.facts) ? `<p style="margin:0 0 ${z(64)};font-size:${z(32)};line-height:1.35">${rich(c.facts)}</p>` : ''}
${punch(c.punchline, { color: RED, size: 42 })}
</div></div>`;
};

T.labels = (s, ctx, p) => {
  const c = s.copy, d = s.data;
  const chips = lines(c.chips);
  const max = d.max == null ? 0 : Math.round(d.max);
  const id = `${p}rh`;
  const hearts = `<svg role="img" aria-label="${max} of ${d.outOf} hearts filled" viewBox="0 0 ${d.outOf * 108} 96" style="flex:none;width:${z(d.outOf * 105)};height:${z(96)}">
<defs><path id="${id}" d="${heartPath}"/></defs>
${Array.from({ length: d.outOf }, (_, i) => i < max
    ? `<use href="#${id}" fill="${i % 2 ? PINK : '#e5432f'}" transform="translate(${48 + i * 108} 42) scale(2.6)"/>`
    : `<use href="#${id}" fill="none" stroke="${GOLD}" stroke-width="1.2" transform="translate(${48 + i * 108} 42) scale(2.6)"/>`).join('')}
</svg>`;
  const labelsBlock = d.showLabels ? `
<div style="display:flex;flex-direction:column;gap:${z(20)};align-items:flex-start;margin:0 0 ${z(24)}">
${chips.map((ch, i) => `<div style="display:flex;align-items:center;gap:${z(20)};background:${i % 2 ? GOLD : PINK};color:#141012;border-radius:${z(18)};padding:${z(24)} ${z(32)};transform:rotate(${i % 2 ? 1 : -1.5}deg);max-width:92%">
<span style="flex:none;width:${z(18)};height:${z(18)};border-radius:50%;background:#141012"></span>
<p style="font-size:${z(32)};line-height:1.3;font-weight:700">"${esc(ch)}"</p></div>`).join('')}
</div>
${punch(c.labelsPunch, { color: RED, mb: 40 })}` : '';
  const divider = d.showLabels && d.showRatings ? `<div aria-hidden="true" style="height:0;border-top:4px dotted ${GOLD};margin:${has(c.labelsPunch) ? 0 : z(16)} 0 ${z(40)}"></div>` : '';
  const ratingsBlock = d.showRatings ? `
${has(c.leadIn) ? `<p style="margin:0 0 ${z(8)};font-size:${z(32)};line-height:1.35;font-weight:700">${rich(c.leadIn)}</p>` : ''}
<div style="display:flex;align-items:center;gap:${z(32)};margin:0 0 ${z(12)}">
<p style="${SHR};font-size:${zs(160)};line-height:1;color:${GOLD}">${max}/${d.outOf}</p>${hearts}
</div>
${has(c.topicsLine) ? `<p style="margin:0 0 ${z(8)};font-size:${z(34)};line-height:1.35">${rich(c.topicsLine, 'font-weight:700')}</p>` : ''}
${has(c.matchesLine) ? `<p style="margin:0 0 ${z(64)};font-size:${z(30)};line-height:1.35">${rich(c.matchesLine)}</p>` : ''}
${punch(c.ratingsPunch)}` : '';
  return `<div class="col">${eyebrow(ctx)}${label('My Labels & Ratings', 32)}
<div class="body">${labelsBlock}${divider}${ratingsBlock}</div></div>`;
};

T.substack = (s, ctx) => {
  const c = s.copy, d = s.data;
  const n = fmt(d.count);
  const size = bigSize(n, 200);
  const top = lines(c.top);
  const item = (t, i) => {
    const k = t.lastIndexOf(' — ');
    const title = k > 0 ? t.slice(0, k) : t, views = k > 0 ? t.slice(k + 3) : '';
    return `<p style="font-size:${z(30)};line-height:1.35"><span style="${SHR};font-size:${zs(32)};letter-spacing:0.04em;color:${GOLD}">${i + 1}.</span> ${rich(title)}${views ? ` — <span style="font-weight:700">${esc(views)}</span>` : ''}</p>`;
  };
  return `<div class="col">${eyebrow(ctx)}${label('My Substack')}
<div class="body">
<p style="${SHR};font-size:${zs(size)};line-height:1.05;color:${GOLD}">${n}</p>
${has(c.callout) ? `<p style="margin:0 0 ${z(20)};${SHR};font-size:${zs(84)};line-height:1.05;letter-spacing:0.02em;color:${GOLD}">${rich(c.callout)}</p>` : ''}
${has(c.monthLine) ? `<p style="margin:0 0 ${z(24)};font-size:${z(32)};line-height:1.35">${rich(c.monthLine)}</p>` : ''}
${top.length ? `<p style="margin:0 0 ${z(10)};${SHR};font-size:${zs(40)};line-height:1.2;letter-spacing:0.03em;color:${PINK}">Top ${top.length}:</p>
<div style="display:flex;flex-direction:column;gap:${z(8)};margin:0 0 ${z(24)}">${top.slice(0, 3).map(item).join('')}</div>` : ''}
${has(c.topics) ? `<p style="margin:0 0 ${z(24)};font-size:${z(26)};line-height:1.4;color:#d9cfc6">${rich(c.topics)}</p>` : ''}
${punch(c.ask, { color: RED, ls: '0.03em' })}
${has(c.url) ? `<p style="margin:${z(12)} 0 0;font-size:${z(32)};line-height:1.35;font-weight:700">${esc(c.url)}</p>` : ''}
</div></div>`;
};

T.summary = (s, ctx) => {
  const c = s.copy, d = s.data;
  const tile = (lbl, inner, pad = 24) => `<div class="tile" style="border:4px dotted ${GOLD};border-radius:${z(24)};padding:${z(18)} ${z(pad)}"><p style="margin:0 0 ${z(6)};font-size:${z(20)};letter-spacing:0.16em;font-weight:700;color:${GOLD}">${lbl}</p>${inner}</div>`;
  return `<div class="col">${eyebrow(ctx)}${label(c.label, 24)}
<div class="body">
<div style="display:flex;flex-direction:column;gap:${z(14)}">
${has(c.topPost) ? tile('#1 POST', `<p style="font-size:${z(30)};line-height:1.3;font-weight:700">${rich(c.topPost)}</p>`) : ''}
${d.tiles.length ? `<div style="display:grid;grid-template-columns:repeat(${d.tiles.length},minmax(0,1fr));gap:${z(14)}">
${d.tiles.map(t => `<div class="tile" style="border:4px dotted ${GOLD};border-radius:${z(24)};padding:${z(18)} ${z(20)}"><p style="margin:0 0 ${z(4)};font-size:${z(18)};letter-spacing:0.12em;font-weight:700;color:${GOLD}">${t.label}</p><p style="${SHR};font-size:${zs(52)};line-height:1.15;color:${PINK}">${esc(t.value)}</p></div>`).join('')}
</div>` : ''}
${has(c.topTopic) ? tile('TOP TOPIC', `<p style="${SHR};font-size:${zs(42)};line-height:1.15;letter-spacing:0.02em;color:${RED}">${rich(c.topTopic)}</p>`) : ''}
${d.roles.length ? tile('RANGE', `<div style="display:flex;flex-wrap:wrap;gap:${z(8)} ${z(32)}">${d.roles.map((r, i) => `<p style="${SHR};font-size:${zs(34)};line-height:1.2;letter-spacing:0.05em;color:${ROLE_COLORS[i]}">${esc(r)}</p>`).join('')}</div>`) : ''}
</div>
${punch(c.signoff, { color: GOLD, size: 48, mt: 32 })}
${has(c.mineLead) || has(c.mineUrl) ? `<p style="margin:${z(6)} 0 0;font-size:${z(32)};line-height:1.35">${rich(c.mineLead)}${has(c.mineUrl) ? `<br><span style="font-weight:700">${esc(c.mineUrl)}</span>` : ''}</p>` : ''}
</div></div>`;
};

/**
 * The full HTML for one slide. `ctx` = {year, n, total}. `p` prefixes every SVG id so ids are unique
 * within the slide and across slides on the same page.
 */
export function renderSlide(slide, ctx) {
  const p = `w${slide.id}-`;
  const decor = DECOR[slide.id];
  return `<div class="slide" data-slide="${slide.id}" data-limit="${decor.limit}" data-rebalance="${decor.rebalance === false ? 0 : 1}" style="--z:1${decor.maxWidth ? `;--col-max:${decor.maxWidth}px` : ''}">
${decor.svg(p)}
${T[slide.id](slide, ctx, p)}
</div>`;
}

export function renderDeck(deck, year) {
  return deck.included.map(s => renderSlide(s, { year, n: s.n, total: s.total }));
}
