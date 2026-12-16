# Prep Coach

A small daily interview-practice app. You solve problems in a coding pad, run the tests in your browser, and a coach gives you hints that teach instead of handing over the answer. It's built for about 15 minutes a day.

## What's in this first version

- **Coding pad:** problem on the left, a Python editor on the right (autocomplete off, like a real interview), and tests plus output underneath. Ctrl/Cmd+Enter runs the tests.
- **Python runs in your browser** through Pyodide, which is bundled locally, so code never leaves your machine. A run that goes past 8 seconds is stopped, which catches infinite loops.
- **Seven original problems:**
  - Three multi-part builds where each part unlocks the next: a cache with expiry and stats, a versioned config store, and a fault-tolerant work queue. They're modeled on the multi-part style reported in public interview write-ups.
  - Four pattern drills: hashing, sliding window, BFS on a grid, and merging intervals.
  - All statements are written for this app. Nothing is copied from LeetCode.
- **Coach:** a four-step hint ladder for each part (Nudge, Concept, Plan, Fix). The Hint button climbs the ladder and costs a little XP. The coach also offers a free nudge on its own if the same test fails twice in a row, or if you pause for 90 seconds with tests failing.
- **Interview mode:** hides the coach and starts a 45-minute timer.
- **Progress:** XP, levels, a daily streak (with one free miss a week) and a skill tree where weak topics are highlighted. It's all stored in your browser's localStorage.

## Run it

You need Node 20 or newer.

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:3000.

`npm install` copies Pyodide into `public/pyodide` so the Python runner works offline. The editor itself loads from the jsDelivr CDN.

## Live hints from your Claude plan (no API key)

When [Claude Code](https://claude.com/claude-code) is installed and signed in on the same computer, the app's local server asks it for each hint with `claude -p`. That uses your Claude plan, not an API key.

- The server checks for Claude Code on startup. The coach panel says which hint source is active.
- The call runs with no tools, no MCP servers and no saved session. It also removes `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN` from the child process, so it can't fall back to API billing by accident.
- The prompt includes your code, the failing tests, the written ladder and the reference solution, with instructions to give one hint at the level you asked for and never the solution. Replies that look like a code dump are thrown away and replaced with the written hint.
- If Claude Code isn't installed, hits a usage limit or errors, you get the written hint for that step instead, with a short note.

Settings go in `.env.local` (see `.env.example`):

| Setting | What it does |
| --- | --- |
| `HINT_SOURCE` | `claude-code` (default) or `written` to use only the hints written ahead |
| `CLAUDE_HINT_MODEL` | Optional model name passed to `claude --model` |
| `CLAUDE_BIN` | Path to the `claude` command if it isn't on your PATH |

**Keep the hint route local.** It runs a command on the machine that serves the app, using your Claude sign-in. The dev and start scripts bind to 127.0.0.1 for that reason. Don't host this server publicly with `HINT_SOURCE=claude-code`. On Vercel the app switches to written hints automatically.

## A public demo later

Anthropic doesn't allow third-party apps to offer claude.ai sign-in to other people, so a public version can't use visitors' Claude plans. The plan for a public demo is:

1. Written hints only, which work with no backend.
2. An optional "bring your own Anthropic API key" setting that stays in the visitor's browser and calls the API directly from there.

Neither is built yet.

## Checks

```bash
npm run typecheck
npm run test:problems   # runs every reference solution against its tests in Pyodide
npm run build
```

## Layout

| Path | What's there |
| --- | --- |
| `app/` | Pages and the `/api/hint` and `/api/coach` routes |
| `components/` | The pad, home screen, stats bar and the Dart mascot |
| `lib/problems/` | Problem statements, tests and hint ladders |
| `solutions/` | Reference solutions. These are read only by the server for hints and never sent to the browser |
| `public/runner/` | The Pyodide worker and the Python test harness |
| `lib/claudeCode.ts` | The `claude -p` wrapper |

## Workflow

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: a branch and a squash-merged pull request per change, no
Claude attribution in commits or pull requests (the `commit-msg` hook and the `pr-text` check refuse it), and
README.md updated in the same commit as any change to the app (the `pre-commit` hook checks). `npm install`
turns the hooks on. CI runs the typecheck and `npm run test:problems` on every pull request.
