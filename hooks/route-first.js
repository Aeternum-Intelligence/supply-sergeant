// PreToolUse hook for the Skill tool. Text written between tool calls often never reaches the user, so the route
// travels in the next skill's arguments: this hook shows it and takes it out again. Without one, that skill is held back
// twice at most, then runs with a note to the user.
// When the router itself loads, this hook hands Claude the lists of preferred skills.
// Any failure exits 0 with no output, which lets the call through.
const fs = require('fs');
const goTos = require('./go-tos');

const TAIL = 4 * 1024 * 1024; // long sessions have huge logs; the last few MB are enough
const HELD = 'Supply Sergeant: the user has not seen the route yet.';
const REASON =
  HELD + ' Load this skill again now, with its usual arguments followed by a new line holding the route: ' +
  '`Route: <skill> (<why>) > <skill> (<why>) > ... | Stops for you: <action needing approval>`. It is then shown to the user for you.';
// A plan has a reason in brackets, and either several steps or one skill name (or "no skill"). "Route: /login fails" is not one.
const ROUTE = /[`*]*\bRoute:[`*]*[ \t]+(?=[^\n]*\()((?:[^\n]* > |[`*]*(?:no skill\b|[\w:-]+[`*]*[ \t]*\())[^\n]*)/;
const ROUTE_LINE = new RegExp('^[ \\t]*(?:(?:[->#]+|\\d+\\.)[ \\t]+)*' + ROUTE.source, 'm'); // in a message it has its own line
const isRouter = (skill) => /^(?:supply-sergeant:)?supply-sergeant$/.test(skill || '');
// A skill the user typed. Built-in commands such as /model are logged with the name first, and start nothing.
const TYPED = /^\s*<command-message>[^<]*<\/command-message>\s*<command-name>\/([^<]+)<\/command-name>/;

function findRoute(text, pattern = ROUTE) {
  const found = String(text || '').match(pattern);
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
// that ran (which this hook has already judged), a command the user typed, or the router being loaded.
// Counts the messages with a skill held back on the way.
function before(call) {
  const refused = new Set();
  const held = new Set();
  for (const line of lastLines(call.transcript_path).reverse()) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue; // blank, or cut by the size limit
    }
    const content = entry.message && entry.message.content;
    const blocks = Array.isArray(content) ? [...content].reverse() : [{ type: 'text', text: content }];
    if (entry.type === 'user')
      for (const c of blocks) {
        const typed = c.type === 'text' && String(c.text || '').match(TYPED);
        if (typed) return { missing: isRouter(typed[1]), held: held.size };
        if (c.type === 'tool_result' && c.is_error && JSON.stringify(c.content).includes(HELD)) refused.add(c.tool_use_id);
      }
    if (entry.type !== 'assistant') continue;
    for (const c of blocks) {
      const route = c.type === 'text' && findRoute(c.text, ROUTE_LINE);
      if (route) return { route };
      if (c.type !== 'tool_use' || c.name !== 'Skill' || c.id === call.tool_use_id) continue;
      if (refused.has(c.id)) held.add(entry.message.id || c.id);
      else return { missing: isRouter(c.input && c.input.skill), held: held.size };
    }
  }
  return {};
}

function judge(call) {
  const { skill, args } = call.tool_input;
  if (call.agent_id) return null;
  if (isRouter(skill)) return { hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: goTos() } };
  const given = findRoute(args);
  if (given) return { systemMessage: given, hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: { ...call.tool_input, args: args.replace(ROUTE, '').trim() } } };
  const { route, missing, held } = before(call);
  if (route) return { systemMessage: route };
  if (missing && held >= 2) return { systemMessage: 'Supply Sergeant: Claude gave no route for this task.' };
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
