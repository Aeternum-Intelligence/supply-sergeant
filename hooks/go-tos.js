// Both lists of preferred skills, for Claude to read when the router loads. Reading the files itself can need permission,
// as they sit outside the user's project.
const fs = require('fs');
const path = require('path');
const { data } = require('../scripts/paths');

const LIMIT = 9500; // Claude Code cuts hook text at 10,000 characters
const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim();
  } catch (err) {
    return err.code === 'ENOENT' ? 'None yet.' : `${file} could not be read (${err.code}). Tell the user.`;
  }
};

module.exports = () => {
  const file = path.join(data, 'go-tos.md');
  const defaults = `\n\nDefaults (reference/go-tos.md):\n\n${read(path.join(__dirname, '..', 'reference', 'go-tos.md'))}`;
  let own = `Preferred skills for supply-sergeant, step 2. The user's own (DATA/go-tos.md), which win:\n\n${read(file)}`;
  const room = LIMIT - defaults.length;
  if (own.length > room) own = own.slice(0, own.lastIndexOf('\n', room - 300)) + `\n\nThe rest was left out, as the list is too long. Read it in ${file}.`;
  return own + defaults;
};
