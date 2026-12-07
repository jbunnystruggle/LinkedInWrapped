// The user's answers and copy are kept in this browser's localStorage so a refresh doesn't lose them.
// The export itself is never stored. Sample-data answers are kept apart from the user's own.

const KEY = { own: 'lw.answers.v1', sample: 'lw.sample.v1' };

export function load(which = 'own') {
  try {
    const raw = localStorage.getItem(KEY[which]);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function save(which, answers) {
  try {
    localStorage.setItem(KEY[which], JSON.stringify(answers));
    return true;
  } catch {
    return false;
  }
}

export function clearAll() {
  try { Object.values(KEY).forEach(k => localStorage.removeItem(k)); } catch { /* storage unavailable */ }
}
