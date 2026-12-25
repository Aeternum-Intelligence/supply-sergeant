// Where things live. Everything personal is in `data`, outside this repo, so it survives updates and is never shared.
const path = require('path');
const os = require('os');

const config = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
module.exports = { config, data: path.join(config, 'supply-sergeant') };
