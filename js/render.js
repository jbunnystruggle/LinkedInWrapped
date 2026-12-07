// Browser-only: lays out rendered slides (balance and decor clearance) and exports them as a PDF.
// Uses the vendored html-to-image and jsPDF; nothing leaves the device.

const MIN_Z = 0.7;
const MAX_Z = 1.3;
const REBALANCE_GAP = 190; // content ending more than ~250px above the decor (limit is 60px above it)
const TEXT_PAD = 12;

export async function fontsReady() {
  await Promise.all([
    document.fonts.load('400 64px Shrikhand'),
    document.fonts.load('400 32px Karla'),
    document.fonts.load('700 32px Karla'),
  ]).catch(() => {});
  await document.fonts.ready;
}

function contentBottom(col) {
  let b = 0;
  for (const ch of col.children) b = Math.max(b, ch.offsetTop + ch.offsetHeight);
  return col.offsetTop + b;
}

function overflowsX(col) {
  if (col.scrollWidth > col.clientWidth + 1) return true;
  for (const e of col.querySelectorAll('p, h1, .tile')) if (e.scrollWidth > e.clientWidth + 1) return true;
  return false;
}

function fitTitle(slide) {
  const t = slide.querySelector('[data-maxlines]');
  if (!t) return;
  const max = +t.dataset.maxlines;
  let size = parseFloat(getComputedStyle(t).fontSize);
  const lineCount = () => Math.round(t.offsetHeight / (size * 1.05));
  while ((lineCount() > max || t.scrollWidth > t.clientWidth + 1) && size > 72) {
    size -= 8;
    t.style.fontSize = `${size}px`;
  }
}

/**
 * Balances one slide: shrinks body type when content runs into the decor zone or past the column,
 * enlarges it when the slide ends far above the decor. Marks the slide when even the smallest size
 * doesn't fit, so the app can ask for shorter copy.
 */
export function balance(slide) {
  const col = slide.querySelector('.col');
  const limit = +slide.dataset.limit;
  const rebalance = slide.dataset.rebalance === '1';
  fitTitle(slide);
  const setZ = v => slide.style.setProperty('--z', v.toFixed(3));
  const fits = () => contentBottom(col) <= limit && !overflowsX(col);
  setZ(1);
  let zv = 1;
  if (!fits()) {
    let lo = MIN_Z, hi = 1;
    setZ(lo);
    if (!fits()) { zv = lo; slide.dataset.overflow = '1'; }
    else {
      for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; setZ(mid); if (fits()) lo = mid; else hi = mid; }
      zv = lo;
    }
  } else if (rebalance && contentBottom(col) < limit - REBALANCE_GAP) {
    let lo = 1, hi = MAX_Z;
    setZ(hi);
    if (fits()) lo = hi;
    else for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; setZ(mid); if (fits()) lo = mid; else hi = mid; }
    zv = lo;
  }
  setZ(zv);
  if (zv > MIN_Z || fits()) delete slide.dataset.overflow;
  return { z: zv, bottom: contentBottom(col), overflow: slide.dataset.overflow === '1' };
}

/* ---------- decor clearance ---------- */

function toSlide(rect, base, k) {
  return { l: (rect.left - base.left) / k, t: (rect.top - base.top) / k, r: (rect.right - base.left) / k, b: (rect.bottom - base.top) / k };
}
const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

/** Line boxes of every text run, plus content graphics (tiles, icons, heart rows). */
function contentRects(slide, base, k) {
  const out = [];
  const col = slide.querySelector('.col');
  const walker = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (!n.textContent.trim()) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) out.push(toSlide(r, base, k));
  }
  for (const e of col.querySelectorAll('svg, .tile')) out.push(toSlide(e.getBoundingClientRect(), base, k));
  return out.map(r => ({ l: r.l - TEXT_PAD, t: r.t - TEXT_PAD, r: r.r + TEXT_PAD, b: r.b + TEXT_PAD }));
}

function candidates(dir) {
  const out = [];
  for (let s = 20; s <= 200; s += 20) {
    if (dir === 'ur') out.push([0, -s], [s, 0], [s, -s]);
    else if (dir === 'r') out.push([s, 0], [s, -s / 2], [s, s / 2]);
    else out.push([0, s], [s / 2, s], [-s / 2, s]);
  }
  return out;
}

/** Moves any motif that touches text (never the text). A motif with no clear spot nearby is hidden. */
export function clearDecor(slide) {
  const base = slide.getBoundingClientRect();
  const k = base.width / 1080 || 1;
  const text = contentRects(slide, base, k);
  let moved = 0, hidden = 0;
  for (const m of slide.querySelectorAll('svg.decor [data-m]')) {
    if (m.dataset.t === undefined) m.dataset.t = m.getAttribute('transform') || '';
    m.setAttribute('transform', m.dataset.t);
    m.style.display = '';
    const collides = () => { const r = toSlide(m.getBoundingClientRect(), base, k); return text.some(t => hit(r, t)); };
    if (!collides()) continue;
    let ok = false;
    for (const [dx, dy] of candidates(m.dataset.m)) {
      m.setAttribute('transform', `translate(${dx} ${dy}) ${m.dataset.t}`);
      if (!collides()) { ok = true; break; }
    }
    if (ok) moved++;
    else { m.setAttribute('transform', m.dataset.t); m.style.display = 'none'; hidden++; }
  }
  return { moved, hidden };
}

export function layout(slide) {
  const b = balance(slide);
  const d = clearDecor(slide);
  return { ...b, ...d };
}

/* ---------- PDF ---------- */

/** One 1080×1350 page per slide, in order. Returns a Blob. */
export async function slidesToPdf(slides, { onProgress = () => {}, pixelRatio = 2, quality = 0.92 } = {}) {
  const { jsPDF } = window.jspdf;
  const h2i = window.htmlToImage;
  const pdf = new jsPDF({ unit: 'px', format: [1080, 1350], orientation: 'portrait', hotfixes: ['px_scaling'], compress: true });
  const fontEmbedCSS = await h2i.getFontEmbedCSS(slides[0]);
  for (let i = 0; i < slides.length; i++) {
    onProgress(i, slides.length);
    const data = await h2i.toJpeg(slides[i], {
      width: 1080, height: 1350, pixelRatio, quality, fontEmbedCSS, backgroundColor: '#141012',
      style: { transform: 'none', margin: '0' },
    });
    if (i > 0) pdf.addPage([1080, 1350], 'portrait');
    pdf.addImage(data, 'JPEG', 0, 0, 1080, 1350, undefined, 'FAST');
  }
  onProgress(slides.length, slides.length);
  return pdf.output('blob');
}
