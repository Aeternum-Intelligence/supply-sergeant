# No installed skill fits

1. Search the marketplaces already on this machine: `S/search-catalogs.js <keyword> [keyword...]`
2. If no result truly fits, always search GitHub with 1 to 4 single-word keywords for the job, never client, project or personal names: `S/scan-github.js --find <keyword> [keyword...]`
3. If GitHub has nothing that fits, or the search failed, use WebSearch (`"SKILL.md" <topic>`, `Claude Code plugin <topic>`).
4. Before suggesting a repo, read the `SKILL.md` that matters and run `S/vet.js <owner/repo>`. A keyword match is not a use-case match.
5. Give at most 3 suggestions. For each: name, what it adds to this task, source URL, maintainer, what the check found, and the install command it printed, which pins the version that was checked. If nothing is worth installing, say so in one line, naming where you looked and the keywords. The final report always has this result.
6. Carry on with the task using the best method available. Do not wait for an answer about installing.
