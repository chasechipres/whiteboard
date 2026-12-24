# Contributing

This is a small personal project. The rules below keep changes reviewable and the README accurate.
Changes made with Claude follow the same rules (CLAUDE.md's "Changing this repo").

## Get set up

Node 20 or newer, then `npm install`. That copies Pyodide into `public/pyodide` and points git at the hooks in
`.githooks/` (`git config core.hooksPath .githooks`).

## Make the change

1. Branch off an up-to-date `main`: `git switch main && git pull --ff-only && git switch -c feat/…` (or `fix/`,
   `docs/`, `chore/`). One topic per branch.
2. Commit with a short imperative subject (72 characters or fewer, like "Add a spreadsheet problem"), and a
   body only when the why isn't obvious. **No Claude attribution:** no `Co-Authored-By`, session links or
   "Generated with" lines, and commit as yourself, not an Anthropic noreply address. The commit-msg hook refuses
   both.
3. **Update README.md in the same commit** when the change affects what the app does, its setup, commands,
   settings or file layout.
4. Run the checks: `npm run typecheck && npm test && npm run build`. The pre-commit hook runs the
   first two when code is staged, and refuses a staged `.env` file or API key.

## Open the pull request

Title like a commit subject. Body, in this order:

- **Summary:** what changes and why, in 1 to 3 sentences.
- **Changes:** a bullet per file or behavior, naming the file.
- **Testing:** the commands run and their result, plus anything checked by hand or not checked.

The `pr-text` check refuses Claude attribution in the title or body, since a squash merge turns them into the
commit on `main`, and in any commit on the branch: its message, or an Anthropic noreply author or committer.
The footer that Claude's cloud sessions add to a description by themselves is removed for you. The pre-push hook checks
the commits before they leave your computer; by hand it's `sh .githooks/check-commits origin/main HEAD`.

## Merging

A PR is merged when the `checks` job (typecheck, unit tests, problem tests, build) and `pr-text` pass. It's merged with
**squash**, so the PR title becomes the commit on `main`, and the branch is deleted afterward.
