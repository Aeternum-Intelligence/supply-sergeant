#!/usr/bin/env node
// Search the plugin marketplaces already on this machine. Read-only, no network.
// Usage: node search-catalogs.js <keyword> [keyword...]
const fs = require('fs');
const path = require('path');
const os = require('os');

const terms = process.argv.slice(2).join(' ').toLowerCase().split(/\s+/).filter(Boolean);
if (!terms.length) {
  console.error('Usage: node search-catalogs.js <keyword> [keyword...]');
  process.exit(1);
}

const claudeDir = path.join(os.homedir(), '.claude');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

const markets = readJson(path.join(claudeDir, 'plugins', 'known_marketplaces.json'));
const enabled = readJson(path.join(claudeDir, 'settings.json')).enabledPlugins || {};

// Match at the start of a word, so "pid" does not hit "rapid".
const patterns = terms.map((t) => [t, new RegExp('(^|[^a-z0-9])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))]);

const hits = [];
let searched = 0;
for (const [market, info] of Object.entries(markets)) {
  let plugins;
  try {
    plugins = readJson(path.join(info.installLocation, '.claude-plugin', 'marketplace.json')).plugins || [];
  } catch (err) {
    console.error(`Skipped ${market}: ${err.message}`);
    continue;
  }
  searched += plugins.length;
  for (const p of plugins) {
    const name = p.name.toLowerCase();
    const text = [name, p.description, p.category, ...(p.keywords || []), ...(p.tags || [])].join(' ').toLowerCase();
    const matched = patterns.filter(([, re]) => re.test(text)).map(([t]) => t);
    if (!matched.length) continue;
    const score = matched.length * 10 + patterns.filter(([, re]) => re.test(name)).length;
    hits.push({ p, market, matched, score });
  }
}

hits.sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name));
console.log(`${hits.length || 'No'} matches for "${terms.join(' ')}" in ${searched} plugins.`);
for (const { p, market, matched } of hits.slice(0, 15)) {
  const id = `${p.name}@${market}`;
  const state = enabled[id] === true ? ' [enabled]' : enabled[id] === false ? ' [installed but disabled]' : '';
  const src = p.source && typeof p.source === 'object' ? p.source.url || p.source.repo : null;
  const author = p.author && (p.author.name || p.author);
  console.log(`\n${id}${state}  (matched: ${matched.join(', ')})`);
  console.log(`  ${(p.description || 'No description').slice(0, 250)}`);
  console.log(`  by: ${author || 'not stated'} | source: ${src || p.homepage || 'inside marketplace ' + market}`);
  if (!state) console.log(`  install: /plugin install ${id}`);
}
if (hits.length > 15) console.log(`\n${hits.length - 15} more not shown. Add keywords to narrow.`);
