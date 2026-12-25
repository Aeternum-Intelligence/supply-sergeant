# Quartermaster

A Claude Code plugin that hands Claude the right skill for each job.

If you have a lot of skills installed, Claude often overlooks them or picks the wrong one of several that overlap. Quartermaster makes it choose on purpose, tell you what it chose, and look for something better when nothing you have fits.

```
Route: brainstorming (scope is clear) > systematic-debugging (cause first) > code-review (the diff) > verification-before-completion (proof) | Stops for you: git push
```

## What it does

- **Routes every task.** One line shows which skills will run and why, then Claude starts. Typos and one-value edits take a short route.
- **Finds missing skills.** When nothing installed knows the subject, it searches your plugin marketplaces and then GitHub.
- **Surveys GitHub on first use.** It asks about your work, then looks through public skill and plugin repos with 100 or more stars. You get about 10 picks: some that fit your work, and some you may not know exist.
- **Keeps looking.** A weekly scan suggests up to 5 new ones. A monthly check lists plugins you don't use and skills that overlap.
- **Checks before installing.** It reads the text files of a repo at one exact version, lists what it could not read, tells you what could run on your computer, and installs only that version. Nothing is installed until you say yes to it.
- **Learns your preferences.** Say "use X instead, from now on" and it will.

## Install

```
/plugin marketplace add Aeternum-Intelligence/quartermaster
/plugin install quartermaster@quartermaster
```

Start a new session and give Claude something to do. The first task sets it up.

You need Node.js 20 or newer, git, and Claude Code 2.1.324 or newer (older versions can't install the exact version that was checked). If the GitHub CLI (`gh`) is installed and signed in, the survey uses it and can look inside many more repos.

It works best with [superpowers](https://github.com/obra/superpowers), which supplies the brainstorming, debugging and verification skills in the default route. Without it, Claude does those steps by hand.

## Make it yours

Your choices live in `~/.claude/quartermaster/`, outside the plugin, so updates never overwrite them.

| File | What it holds |
|---|---|
| `go-tos.md` | Your preferred skill for each kind of task. Wins over the defaults |
| `profile.json` | Your work in one sentence, search keywords, and switches: `"survey": false` stops the first survey and the weekly scan, `"searchForTasks": false` stops searches when a task has no fitting skill, `"rulesReview": true` turns on a monthly review of your CLAUDE.md files |
| `discover.md` | Every repo the survey found, sorted by type of work |

## Privacy and safety

- A small hook adds a reminder to each message you send. It reads your message on your computer to skip commands and replies like "yes". It sends nothing anywhere.
- The scripts contact GitHub only. Searches contain your keywords, or words about the task, and Claude is told never to use client, company, project or personal names. If `gh` is signed in, survey searches are made as your GitHub account and ask only for public repos.
- The monthly checks read your Claude Code history on your computer to count which skills were used. The script prints counts and folder paths, not your conversations.
- The safety check looks for known warning signs, such as code that runs by itself, hidden text, and downloads that run straight away. A clean result is not proof that a skill is safe.

## Remove

```
/plugin uninstall quartermaster@quartermaster
```

Then delete `~/.claude/quartermaster/` if you don't want to keep your choices.

## Licence

MIT
