# Weekly scan

1. Start it in the background, then carry on with the user's task:
   `S/scan-github.js` (add `--force` when the user asked for it)
2. When the task is finished, read the output, also saved in `DATA/latest.md`. Pick at most 5 that do something no installed skill does and that fit the user's work. Stars can be bought, so they are weak evidence. Before suggesting one, read the `SKILL.md` that matters and run `S/vet.js <owner/repo>`: the scan's risk line is only a first look.
3. End the final report with a `New skills this week:` list. For each: name and link, what it adds, what it can run on this machine, and the install command `vet.js` printed. If none qualify, say `New skills this week: none worth adding`. Then mark it shown: `S/scan-github.js --reported`

Install nothing without a yes to that specific skill, then follow [install.md](install.md).
