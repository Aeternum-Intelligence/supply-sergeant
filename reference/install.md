# Installing a skill the user said yes to

A yes covers one named skill at one version, nothing else in the repo.

1. Use the version that was checked. If it was never checked, run `S/vet.js <owner/repo>` now. Run it again with `--path <skill folder>` to see every match in that skill, then open and judge each one.
2. Stop and ask again, saying what you found in plain words, if it runs something by itself, starts a server, installs from another repo, or holds anything the user was not told about when they said yes.
3. Install exactly that version:
   - Plugin: `claude plugin marketplace add <owner/repo>@<sha>`, then `claude plugin install <plugin>@<marketplace>`
     This needs Claude Code 2.1.324 or newer. If it is refused, do not fall back to an unpinned install: copy the single skill folder instead, or ask.
   - Single skill folder: `S/vet.js <owner/repo> --sha <sha> --copy <folder>`, with `--as <name>` if the name is taken. It never overwrites.
4. Confirm it is there with `claude plugin list`, or by reading the installed `SKILL.md`. It works from the next session.
5. Say how to remove it: `claude plugin uninstall <plugin>@<marketplace>`, or delete the folder.
6. Offer a `DATA/go-tos.md` row once it has worked well on a real task.

A pinned version does not update by itself. To update, check the new version first, then repeat step 3.
