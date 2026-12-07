// CSV parsing for LinkedIn's export. Pure functions with no DOM, so they run in the browser and in Node tests.
//
// LinkedIn writes most files as RFC 4180 CSV (quotes escaped by doubling them).
// Comments.csv escapes quotes with a backslash instead, so `backslash: true` reads \" as a quote.

export function parseCSV(text, { backslash = false } = {}) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (backslash && ch === '\\' && (text[i + 1] === '"' || text[i + 1] === '\\')) {
        field += text[i + 1];
        i++;
      } else if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === '') { inQuotes = true; continue; }
    if (ch === ',') { row.push(field); field = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

/** Index of the first row whose cells include every name in `required` (case-insensitive). */
export function findHeader(rows, required) {
  const want = required.map(s => s.toLowerCase());
  return rows.findIndex(r => {
    const cells = r.map(c => c.trim().toLowerCase());
    return want.every(w => cells.includes(w));
  });
}

/**
 * Rows → objects keyed by header. Repeated header names (Ad_Targeting.csv has three "Job Titles")
 * are joined with "; " so no column is lost.
 */
export function rowsToObjects(rows, headerIndex = 0) {
  const header = rows[headerIndex].map(h => h.trim());
  return rows
    .slice(headerIndex + 1)
    .filter(r => r.some(cell => cell.trim() !== ''))
    .map(r => {
      const o = {};
      header.forEach((key, j) => {
        const v = (r[j] ?? '').trim();
        if (key in o) { if (v) o[key] = o[key] ? `${o[key]}; ${v}` : v; }
        else o[key] = v;
      });
      return o;
    });
}

/** Parse, find the header row by its required columns, and return objects. Throws a readable error if absent. */
export function readTable(text, required, { file = 'file', backslash = false } = {}) {
  const rows = parseCSV(text, { backslash });
  const hi = findHeader(rows, required);
  if (hi < 0) throw new Error(`${file} doesn't have the expected columns (${required.join(', ')}).`);
  return rowsToObjects(rows, hi);
}
