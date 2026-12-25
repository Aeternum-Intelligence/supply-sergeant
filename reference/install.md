# Installing a skill the user said yes to

A yes covers one named skill at one version, nothing else in the repo.

1. Use the version that was checked. If it was never checked, run `S/vet.js <owner/repo>` now. Open every match it lists that is part of this skill and judge it.
2. Stop and ask again, saying what you found in plain words, if it runs something by itself, starts a server, installs from another repo, or holds anything the user was not told about when they said yes.
3. Install exactly that version:
   - Plugin: `claude plugin marketplace add <owner/repo>@<sha>`, then `claude plugin install <plugin>@<marketplace>`
   - Single skill folder: `S/vet.js <owner/repo> --sha <sha> --copy <folder>`, with `--as <name>` if the name is taken. It never overwrites.
4. Confirm it is there with `claude plugin list`, or by reading the installed `SKILL.md`. It works from the next session.
5. Say how to remove it: `claude plugin uninstall <plugin>@<marketplace>`, or delete the folder.
6. Offer a `DATA/go-tos.md` row once it has worked well on a real task.

A pinned version does not update by itself. To update, check the new version first, then repeat step 3.
