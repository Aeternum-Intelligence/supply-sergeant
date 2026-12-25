# First run

1. If `DATA/profile.json` is missing, ask with `AskUserQuestion`, in one batch: what kinds of work they do (several can apply), which tools or languages they use most, whether GitHub may be searched for skills (once now, then weekly, and when a task has no fitting skill; they may allow only some of these), and whether they want a monthly review of their CLAUDE.md files (two extra agents each month, so it uses more of their plan). Offer choices based on the folders and plugins already here. If you cannot ask, skip this section and leave it for the next session.
2. Write `DATA/profile.json`: `{"work": "<one plain sentence>", "keywords": ["react", ...]}`. Use 6 to 15 single words, most important first. They are sent to GitHub, so never include client, company, project or personal names. If the user does not want GitHub searched on a schedule, add `"survey": false`: it turns off the survey and the weekly scan. If they do not want it searched for a task, add `"searchForTasks": false`. If they want the monthly review, add `"rulesReview": true`. Then do [Preferred skills](#preferred-skills) below.
3. Start the survey in the background, then do the user's task. It takes several minutes:
   `S/discover.js`
4. When it finishes, read the shortlist it prints, also saved in `DATA/discover-top.md`. Do not read `DATA/discover.md`, which is very long. Choose about 10: some that fit their work and some useful ones from outside it that they are unlikely to know. Skip anything an installed skill already does. Before suggesting one, read the `SKILL.md` that matters and run `S/vet.js <owner/repo>`.
5. Show two short lists, **Fits your work** and **You may not know this exists**. For each: name and link, what it would do for them in plain words, what it can run on this machine, and the install command `vet.js` printed. Give the path of the full list, then run `S/discover.js --reported`.

Install nothing without a yes to that specific skill, then follow [install.md](install.md).

## Preferred skills

Once, when `DATA/go-tos.md` does not exist. It settles which skill does a job when several installed ones could.

1. Go through this session's skill list for the kinds of work they do (`work` in `DATA/profile.json`). List the jobs where two or more skills would each do the whole job, and no default row settles it. Skills for different steps, or for different parts of one product, do not compete.
2. Pick one per job. Where the descriptions do not settle it, read both `SKILL.md` files.
3. Ask with `AskUserQuestion`, in one batch of multi-select questions, the most common jobs first: up to 4 jobs in each question, 16 in all. Each option names the job and your pick, then what it beats and why. A question needs two options, so when it holds one job, add "Keep choosing each time". Name any jobs that did not fit. If no skills compete, skip the question and say so in one line. If you cannot ask, stop here and leave it for the next session.
4. Always create the file, even with no rows: it records that you asked. Save only the rows they ticked in `DATA/go-tos.md`, under the header `| Task | Go-to | Notes |`, with what it beats in Notes: `` | UI design | `a:design` | Preferred over `b:design` | ``.
