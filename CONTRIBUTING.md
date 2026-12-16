# Contributing

Prep Coach is a small private app. Every change goes through a pull request, and changes made with Claude follow
the same rules ([CLAUDE.md](CLAUDE.md)).

## How changes land

- Work on a branch, never directly on `main`: `feat/…`, `fix/…`, `docs/…` or `chore/…`, one topic each.
  (GitHub doesn't offer branch protection on free private repos, so this is a convention, not a lock.)
- The **CI** check runs `npm ci`, the typecheck and `npm run test:problems` on Node 22, and checks the latest
  commit message for Claude attribution. The **pr-text** check refuses attribution in the pull request's title
  and body.
- Pull requests are **squash-merged**, so the title becomes the commit on `main`. Write it as a short
  imperative subject (≤ 72 characters), like "Add a two-pointer drill".

## Make the change

1. `git switch main && git pull --ff-only && git switch -c feat/…`
2. Make the change. A new or changed problem needs its tests, hint ladder and reference solution in
   `solutions/`.
3. Run `npm run typecheck` and `npm run test:problems` (and `npm run build` for bigger changes).
4. **Update README.md in the same commit** when you change the app (`app/`, `components/`, `lib/`, `scripts/`,
   `solutions/`, `public/runner/`, `package.json`, `.env.example` or `next.config.*`). The pre-commit hook
   refuses the commit otherwise. If a change truly doesn't affect the README, commit with
   `README_OK=1 git commit …`.
5. Push and open a pull request whose body has:
   - **Summary:** what changes and why, in 1-3 sentences.
   - **Changes:** a bullet per file or behavior, naming the file.
   - **Testing:** the commands run and their result, plus anything checked by hand.

## Hooks

`npm install` points git at `.githooks/` (or run `git config core.hooksPath .githooks`):

- `commit-msg` refuses `Co-Authored-By` lines for Claude or Anthropic, `noreply@anthropic.com`, Claude session
  links and "Generated with Claude Code".
- `pre-commit` runs `gitleaks` if it's installed, refuses `.env*` files (except `.env.example`), Anthropic API
  keys and private keys, and applies the README rule above.

Don't skip them with `--no-verify`.

## Ground rules

- Problem statements are original. Don't copy from LeetCode or other sites.
- Reference solutions stay server-side; never send them to the browser.
- Keep the `claude -p` hint route local: no tools, no API key fallback, server on `127.0.0.1`.
- Ask before adding a dependency.
