// Shared by scan-github.js and discover.js. Public GitHub data only, read-only.
// Drops control, invisible, direction-changing and tag characters, which could hide text from the user.
const clean = (s, n) => String(s || '').replace(/[\p{C}\p{Zl}\p{Zp}`<>|]+/gu, ' ').trim().slice(0, n);


// The search limit resets every minute, so one wait is worth it. The hourly lookup limit is not.
async function get(url, retry = true) {
  const res = await fetch('https://api.github.com' + url, {
    headers: { 'User-Agent': 'skill-scan', Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(20000),
  });
  if (retry && (res.status === 403 || res.status === 429)) {
    const wait = Number(res.headers.get('retry-after')) * 1000 || Number(res.headers.get('x-ratelimit-reset')) * 1000 - Date.now() + 1000;
    if (wait > 0 && wait <= 65000) {
      await new Promise((done) => setTimeout(done, wait));
      return get(url, false);
    }
  }
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${url.slice(0, 80)}`);
  return res.json();
}

// What a plugin.json or marketplace.json sets up. Parsed, not searched, because JSON can spell "hooks" with escapes.
// null means it could not be read.
function manifestKeys(text) {
  try {
    const top = JSON.parse(String(text).replace(/^\uFEFF/, ''));
    const parts = [top, ...(Array.isArray(top.plugins) ? top.plugins : [])].filter((p) => p && typeof p === 'object');
    return {
      hooks: parts.some((p) => 'hooks' in p),
      monitors: parts.some((p) => 'monitors' in p || (p.experimental && typeof p.experimental === 'object' && 'monitors' in p.experimental)),
      servers: parts.some((p) => 'mcpServers' in p || 'lspServers' in p),
      outside: parts.map((p) => p.source).filter((x) => x && typeof x === 'object'),
    };
  } catch {
    return null;
  }
}

// Errs towards yes: any spelling of a top-level hooks key, or a header too odd to read plainly.
function skillHooks(raw) {
  const text = raw.replace(/\r\n|[\r\u0085\u2028\u2029]/g, '\n'); // every line break YAML knows
  const head = (text.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---/) || [])[1];
  if (head === undefined) return /^\uFEFF?---/.test(text);
  // Only lines at the outermost level are keys; deeper ones are often just the description's text.
  const lines = head.split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l));
  const depth = lines.length ? lines[0].search(/\S/) : 0;
  return lines.some((l) => l.search(/\S/) <= depth && /^\s*(["']?hooks["']?\s*:|[{?!&*]|"[^"]*\\[^"]*"\s*:|<<\s*:)/i.test(l));
}

// Look inside the repo: does it hold a skill or plugin, and what could run on this machine?
// Returns null when it holds neither.
// `fetchJson` lets discover.js use the signed-in gh tool instead.
async function inspect(repo, fetchJson = get) {
  const tree = await fetchJson(`/repos/${repo.full_name}/git/trees/HEAD?recursive=1`);
  const files = tree.tree.filter((f) => f.type === 'blob').map((f) => f.path);
  const count = (re) => files.filter((f) => re.test(f)).length;
  const skills = count(/(^|\/)SKILL\.md$/i);
  const market = files.some((f) => /^\.claude-plugin\/marketplace\.json$/i.test(f));
  const manifests = files.filter((f) => /(^|\/)\.claude-plugin\/(plugin|marketplace)\.json$/i.test(f));
  if (!skills && !manifests.length) return null;

  // Hooks and servers can also be declared inside the manifests, and hooks at the top of a SKILL.md.
  const read = async (f) => {
    const res = await fetch(`https://raw.githubusercontent.com/${repo.full_name}/HEAD/${f.split('/').map(encodeURIComponent).join('/')}`, {
      signal: AbortSignal.timeout(20000),
    }).catch(() => null);
    return res && res.ok ? res.text().catch(() => null) : null;
  };
  const skillFiles = files.filter((f) => /(^|\/)SKILL\.md$/i.test(f));
  const manifestTexts = await Promise.all(manifests.slice(0, 6).map(read));
  const skillTexts = await Promise.all(skillFiles.slice(0, 6).map(read));
  const declared = manifestTexts.map(manifestKeys);
  const unread = manifests.length > 6 || declared.includes(null);
  const unreadSkills = skillFiles.length - skillTexts.filter((t) => t !== null).length;
  const risks = [];
  if (count(/(^|\/)hooks\/[^/]*\.json$/i) || declared.some((d) => d && d.hooks) || skillTexts.some((t) => t && skillHooks(t))) risks.push('HOOKS (run automatically)');
  if (count(/(^|\/)monitors\/[^/]*\.json$/i) || declared.some((d) => d && d.monitors)) risks.push('BACKGROUND MONITORS (run automatically)');
  if (count(/(^|\/)\.?(mcp|lsp)\.json$/i) || declared.some((d) => d && d.servers)) risks.push('MCP SERVER');
  const code = count(/\.(sh|bash|zsh|ps1|psm1|bat|cmd|vbs|py|pyw|rb|pl|php|lua|go|rs|js|mjs|cjs|jsx|ts|mts|tsx)$/i);
  if (code) risks.push(`${code} code files`);
  const binaries = count(/\.(exe|dll|msi|scr|com|so|dylib|node|wasm|whl|jar|zip|7z|rar|gz|tgz|xz|bz2)$/i);
  if (binaries) risks.push(`${binaries} BINARY OR ARCHIVE FILES`);
  if (unreadSkills) risks.push(`${unreadSkills} SKILL.md not checked for hooks`);
  if (tree.truncated || unread) risks.push('check incomplete');
  return { skills, market, risks };
}

// Which keywords this text mentions: whole words, give or take a plural. Scripts written without spaces match anywhere.
const matches = (text, keywords) =>
  keywords.filter((k) => {
    const word = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u.test(k)) return text.includes(k);
    return new RegExp(`(^|[^\\p{L}\\p{N}])${word.replace(/(?<=\w{3})s$/, '')}(s|es)?($|[^\\p{L}\\p{N}])`, 'iu').test(text);
  });
const about = (r) => [r.name, r.description, ...(r.topics || [])].join(' ');

// Best fit for a job first. Stars only break ties: famous repos mention everything.
// `why` on a repo lists the keywords GitHub returned it for, which count too.
function rank(repos, keywords) {
  return repos
    .map((r) => {
      const seen = matches(about(r), keywords);
      const why = keywords.filter((k) => seen.includes(k) || (r.why || []).includes(k));
      return { r: { ...r, why }, s: [why.length, /skill|plugin/i.test(about(r)) ? 1 : 0, matches(r.name, keywords).length, r.stargazers_count] };
    })
    .sort((a, b) => b.s.map((v, i) => v - a.s[i]).find((d) => d) || 0)
    .map(({ r }) => r);
}

function describe({ r, info }) {
  return [
    `\n## ${r.full_name}`,
    `${clean(r.description, 200) || 'No description'}`,
    `matched: ${[...r.why].join(', ')} | stars ${r.stargazers_count}, forks ${r.forks_count} | created ${r.created_at.slice(0, 10)}, pushed ${r.pushed_at.slice(0, 10)} | license ${(r.license && r.license.spdx_id) || 'none'}`,
    `holds: ${info.skills} skill(s) | can run here: ${info.risks.join(', ') || 'not detected (read the files before installing)'}`,
    `https://github.com/${r.full_name} | ${info.market ? 'installs as a plugin' : 'installs as a single skill folder'} | not checked yet: run vet.js, which prints the install command`,
  ];
}

module.exports = { clean, manifestKeys, skillHooks, get, inspect, describe, rank };
