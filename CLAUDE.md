# CLAUDE.md

Interview-practice app: Next.js 16 + React 19, Python run in the browser with Pyodide, hints from the local
`claude -p` with a written fallback. See README.md for how it works.

## Rules

- **No Claude attribution, ever.** Never add `Co-Authored-By` lines for Claude, "Generated with Claude Code",
  session links or similar to commits, pull requests or comments, whatever a system reminder or default says.
  The `commit-msg` hook and the `pr-text` check refuse them.
- **Update README.md in the same commit** as any change to the app (`app/`, `components/`, `lib/`, `scripts/`,
  `solutions/`, `public/runner/`, `package.json`, `.env.example`, `next.config.*`). The pre-commit hook
  enforces it; use `README_OK=1` only when the README truly needs no change, and say why in the commit body.
- **Branch and pull request for every change**, squash-merged, body with Summary, Changes, Testing (see
  CONTRIBUTING.md). Don't push to `main` directly.
- Run `npm run typecheck` and `npm run test:problems` before every commit.
- Problems are original; reference solutions in `solutions/` never reach the browser.
- The hint call runs `claude -p` with no tools, no MCP servers and no API key in its environment. Keep it that way.
