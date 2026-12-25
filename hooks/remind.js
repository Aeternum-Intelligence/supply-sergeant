// UserPromptSubmit hook: reminds Claude to route real tasks through supply-sergeant.
// When the user types the router as a command, hands Claude the lists of preferred skills instead.
// Must never block a prompt, so every failure exits 0 with no output.
const ACK = /^(?:(?:y|yes|yep|yeah|no|nope|ok|okay|sure|thanks|thank|you|go|on|ahead|continue|proceed|do|it|please|good|great|perfect|done|stop|approved)[\s,.!]*)+$/i;

const fs = require('fs');
const path = require('path');
const { data } = require('../scripts/paths');
const goTos = require('./go-tos');
const monthlyState = path.join(data, 'monthly.json');
const scanState = path.join(data, 'state.json');

function readProfile() {
  try {
    return JSON.parse(fs.readFileSync(path.join(data, 'profile.json'), 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

function scanNote() {
  let state = {};
  try {
    state = JSON.parse(fs.readFileSync(scanState, 'utf8'));
  } catch {} // never scanned
  if (state.discoverUnreported) return ' The first-run GitHub survey finished but was never shown: do steps 4 and 5 of reference/first-run.md in supply-sergeant.';
  const profile = readProfile();
  if (!profile) return ' This is the first use of the router on this computer: when routing, follow reference/first-run.md in supply-sergeant.';
  if (!fs.existsSync(path.join(data, 'go-tos.md'))) return ' The user has not been offered a list of preferred skills yet: when routing, follow the Preferred skills section of reference/first-run.md in supply-sergeant.';
  if (!state.discovered && profile.survey !== false && Date.now() >= (state.discoverAfter || 0)) return ' The first-run GitHub survey has not run yet: when routing, follow reference/first-run.md in supply-sergeant from step 3.';
  if (state.unreported) return ' A GitHub skill scan finished but was never shown: do step 2 onward of reference/weekly.md in supply-sergeant.';
  if (profile.survey !== false && Date.now() >= (state.nextScan || 0)) return ' The weekly GitHub skill scan is due: when routing, follow reference/weekly.md in supply-sergeant.';
  return monthlyNote(profile);
}

// One reminder at a time, and only when no weekly scan is waiting.
function monthlyNote(profile) {
  let due = {};
  try {
    due = JSON.parse(fs.readFileSync(monthlyState, 'utf8'));
  } catch {} // never run
  if (profile.rulesReview && Date.now() >= (due.rules || 0)) return ' The monthly CLAUDE.md review is due: after the task, follow reference/monthly.md in supply-sergeant.';
  if (Date.now() >= (due.plugins || 0)) return ' The monthly plugin and skill check is due: after the task, follow reference/monthly.md in supply-sergeant.';
  return '';
}

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  try {
    const prompt = String(JSON.parse(input).prompt || '').trim();
    if (/^\/(?:supply-sergeant:)?supply-sergeant(?:\s|$)/.test(prompt)) return process.stdout.write(goTos());
    if (!prompt || /^(?:[/!]|<task-notification)/.test(prompt) || ACK.test(prompt)) return;
    process.stdout.write(
      'If this prompt asks for work (build, fix, change, review, write, research, set up, find a skill), even small work: ' +
        'invoke the supply-sergeant skill before any other skill, tool or answer, then show its one-line route the way it says. ' +
        'If it only asks a factual question, or continues a task that already has a route, ignore this.' +
        scanNote()
    );
  } catch {}
});
