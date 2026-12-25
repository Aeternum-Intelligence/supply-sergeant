<p align="center">
  <img src="assets/banner.svg" alt="Supply Sergeant. Hands Claude the right skill for each job." width="100%">
</p>

<p align="center">
  A <a href="https://code.claude.com/docs/en/plugins">Claude Code plugin</a> ·
  <a href="#install">Install</a> ·
  <a href="#what-it-does">What it does</a> ·
  <a href="#make-it-yours">Make it yours</a> ·
  <a href="#privacy-and-safety">Privacy and safety</a>
</p>

If you have a lot of skills installed, Claude often overlooks them or picks the wrong one of several that overlap. Supply Sergeant makes it choose on purpose, tell you what it chose, and look for something better when nothing you have fits.

<p align="center">
  <img src="assets/route.svg" alt="Example. You ask Claude to fix a flaky login test and get it ready to push. The route is brainstorming, systematic-debugging, code-review, then verification-before-completion. Git push needs your yes." width="100%">
</p>

In your terminal, the route is a single line:

`Route: brainstorming (scope is clear) > systematic-debugging (cause first) > code-review (the diff) > verification-before-completion (proof) | Stops for you: git push`

## Install

```
/plugin marketplace add Aeternum-Intelligence/supply-sergeant
/plugin install supply-sergeant@supply-sergeant
```

Start a new session and give Claude something to do. The first task sets it up.

**You need:** Node.js 20 or newer, git, and Claude Code 2.1.324 or newer. Older versions can't install the exact version that was checked.

**Works best with:**
- [superpowers](https://github.com/obra/superpowers), which supplies the brainstorming, debugging and verification skills in the default route. Without it, Claude does those steps by hand.
- The GitHub CLI (`gh`), signed in. The first survey can then look inside many more repos.

## What it does

| Feature | How it works |
|---|---|
| **Routes every task** | One line shows which skills will run and why, then Claude starts. Typos and one-value edits take a short route. |
| **Finds missing skills** | When nothing installed knows the subject, it searches your plugin marketplaces and then GitHub. |
| **Surveys GitHub on first use** | It asks about your work, then looks through public skill and plugin repos with 100 or more stars. You get about 10 picks: some that fit your work, and some you may not know exist. |
| **Keeps looking** | A weekly scan suggests up to 5 new skills. A monthly check lists plugins you don't use and skills that overlap. |
| **Checks before installing** | It reads the text files of a repo at one exact version, lists what it could not read, and tells you what could run on your computer. It installs only that version, and only after you say yes. |
| **Learns your preferences** | On first use it suggests one skill for each job where several you have compete, and saves the ones you approve. Later, say "use X instead, from now on" and it will. |

## Make it yours

Your choices live in `~/.claude/supply-sergeant/`, outside the plugin, so updates never overwrite them.

| File | What it holds |
|---|---|
| `go-tos.md` | Your preferred skill for each kind of task. Wins over the defaults |
| `profile.json` | Your work in one sentence, search keywords, and switches: `"survey": false` stops the first survey and the weekly scan, `"searchForTasks": false` stops searches when a task has no fitting skill, `"rulesReview": true` turns on a monthly review of your CLAUDE.md files |
| `discover.md` | Every repo the survey found, sorted by type of work |

## Privacy and safety

- A small hook adds a reminder to each message you send. It reads your message on your computer to skip commands and replies like "yes". It sends nothing anywhere.
- Both hooks can hand Claude your list of preferred skills, so it does not need permission to open the file.
- A second hook runs when Claude loads a skill. It reads the end of the current session's log on your computer to see whether you have been shown the route. If not, it holds that skill back and asks for it, twice at most. It sends nothing anywhere.
- The scripts contact GitHub only. Searches contain your keywords, or words about the task, and Claude is told never to use client, company, project or personal names. If `gh` is signed in, survey searches are made as your GitHub account and ask only for public repos.
- The monthly checks read your Claude Code history on your computer to count which skills were used. The script prints counts and folder paths, not your conversations.
- The safety check looks for known warning signs, such as code that runs by itself, hidden text, and downloads that run straight away. A clean result is not proof that a skill is safe.

## Remove

```
/plugin uninstall supply-sergeant@supply-sergeant
```

Then delete `~/.claude/supply-sergeant/` if you don't want to keep your choices.

## Upgrading from Quartermaster

This plugin was called Quartermaster until version 1.1.0. Remove the old one first, or both will run:

```
/plugin uninstall quartermaster@quartermaster
/plugin marketplace remove quartermaster
```

To keep your choices, rename the folder `~/.claude/quartermaster/` to `~/.claude/supply-sergeant/` before you install the new one.

## Licence

[MIT](LICENSE). Made by Aeternum Intelligence. Maintained by [@Akash-AET](https://github.com/Akash-AET).
