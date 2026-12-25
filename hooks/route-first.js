// PreToolUse hook for the Skill tool. Text written between tool calls often never reaches the user, so the route
// travels in the next skill's arguments: this hook shows it and takes it out again. Without one, that skill is held back once.
// Any failure exits 0 with no output, which lets the call through.
const fs = require('fs');

const TAIL = 4 * 1024 * 1024; // long sessions have huge logs; the last few MB are enough
const REASON =
  'Supply Sergeant: the user has not seen the route yet. Load this skill again now, with its usual arguments followed by a new line holding the route: ' +
  '`Route: <skill> (<why>) > <skill> (<why>) > ... | Stops for you: <action needing approval>`. It is then shown to the user for you.';
const ROUTE = /[`*]*\bRoute:[`*]*[ \t]+([^\n]*\([^\n]*)/; // a plan has a reason in brackets; "Route: /login fails" is not one
const isRouter = (skill) => /^(?:supply-sergeant:)?supply-sergeant$/.test(skill || '');

function findRoute(text) {
  const found = String(text || '').match(ROUTE);
  return found && 'Route: ' + found[1].replace(/\p{C}+/gu, ' ').replace(/[`*\s]+$/, '').slice(0, 600);
}

function lastLines(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const { size } = fs.fstatSync(fd);
    const start = Math.max(0, size - TAIL);
    const buf = Buffer.alloc(size - start);
    fs.readSync(fd, buf, 0, buf.length, start);
    return buf.toString('utf8').split('\n');
  } finally {
    fs.closeSync(fd);
  }
}

// Reads backwards from this call to whichever comes first: a route written as text, another skill
// (which this hook has already judged), or the router being loaded.
function before(call) {
  for (const line of lastLines(call.transcript_path).reverse()) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue; // blank, or cut by the size limit
    }
    if (entry.type !== 'assistant' || !Array.isArray(entry.message && entry.message.content)) continue;
    for (const c of [...entry.message.content].reverse()) {
      if (c.type === 'text' && findRoute(c.text)) return { route: findRoute(c.text) };
      if (c.type === 'tool_use' && c.name === 'Skill' && c.id !== call.tool_use_id) return { missing: isRouter(c.input && c.input.skill) };
    }
  }
  return {};
}

function judge(call) {
  const { skill, args } = call.tool_input;
  if (call.agent_id || isRouter(skill)) return null;
  const given = findRoute(args);
  if (given) return { systemMessage: given, hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: { ...call.tool_input, args: args.replace(ROUTE, '').trim() } } };
  const { route, missing } = before(call);
  if (route) return { systemMessage: route };
  return missing ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: REASON } } : null;
}

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  try {
    const answer = judge(JSON.parse(input));
    if (answer) process.stdout.write(JSON.stringify(answer));
  } catch {}
});
