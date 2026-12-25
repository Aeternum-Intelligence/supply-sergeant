// scan/state.json, shared by scan-github.js and discover.js.
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'scan');
const stateFile = path.join(dir, 'state.json');
fs.mkdirSync(dir, { recursive: true });

// PowerShell writes a byte order mark that JSON.parse rejects.
const readJson = (f, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return fallback;
  }
};

// nextScan: when the hook should ask again. unreported: a list the user has not seen yet.
// seen / rejected: repo name -> when it was listed / found to hold no skill.
const EMPTY = { nextScan: 0, unreported: false, seen: {}, rejected: {} };
function load() {
  let raw;
  try {
    raw = fs.readFileSync(stateFile, 'utf8');
  } catch {
    return { ...EMPTY };
  }
  try {
    return { ...EMPTY, ...JSON.parse(raw.replace(/^\uFEFF/, '')) };
  } catch {
    fs.copyFileSync(stateFile, stateFile + '.corrupt');
    console.error('state.json was unreadable; kept a copy as state.json.corrupt and started fresh.');
    return { ...EMPTY };
  }
}
// Re-read before every write so an overlapping scan keeps its entries; rename so a kill cannot truncate.
function update(changes) {
  const now = load();
  const next = {
    ...now,
    ...changes,
    seen: { ...now.seen, ...changes.seen },
    rejected: { ...now.rejected, ...changes.rejected },
  };
  const tmp = `${stateFile}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 1));
  fs.renameSync(tmp, stateFile);
}

module.exports = { dir, load, update, readJson };
