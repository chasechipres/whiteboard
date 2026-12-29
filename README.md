# Whiteboard

[![checks](https://github.com/chasechipres/whiteboard/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/chasechipres/whiteboard/actions/workflows/checks.yml)

Coding interview practice in your browser, with a coach that nudges you toward the idea instead of handing you the answer.

**[Try the demo](https://chasechipres.github.io/whiteboard/)**. It runs entirely in your browser, with the hints written ahead. Run it on your own computer with Claude Code signed in and the coach reads your code and writes each hint live.

![A replay: an attempt is typed, the tests run, and the coach's hints appear one step at a time](docs/replay.gif)

## Quick start

You need Node 20 or newer.

```bash
git clone https://github.com/chasechipres/whiteboard.git
cd whiteboard
npm install
npm run dev
```

Then open http://127.0.0.1:3000 and pick a problem. If [Claude Code](https://claude.com/claude-code) is installed and signed in, hints are written live from your Claude plan; otherwise you get the written hints. No API key needed.

`npm install` copies Pyodide into `public/pyodide` so the Python runner works offline. The editor itself loads from the jsDelivr CDN.

## What it does

![A problem in the dark theme: the statement on the left, code over a failed test showing its input, what was expected and what came back, and the coach's hints and runs on the right](docs/screenshots/practice.png)

Dark is the default. The switch at the top right changes to light, and the choice is remembered:

| Dark | Light |
| --- | --- |
| ![Home in the dark theme: streak, level and topics on the left, the next problem and the list on the right](docs/screenshots/home.png) | ![Home in the light theme](docs/screenshots/home-light.png) |
| ![An interview's summary above the problem, in the dark theme](docs/screenshots/interview.png) | ![The same problem page in the light theme](docs/screenshots/practice-light.png) |

On a phone, one panel shows at a time:

<p>
  <img src="docs/screenshots/mobile/home.png" width="230" alt="Home on an iPhone 15: progress, the next problem and the list">
  <img src="docs/screenshots/mobile/code.png" width="230" alt="Code on an iPhone 15: the editor with the first failed test under it">
  <img src="docs/screenshots/mobile/coach.png" width="230" alt="The coach on an iPhone 15: a run and the hint after it">
  <img src="docs/screenshots/mobile/code-light.png" width="230" alt="Code on an iPhone 15 in the light theme">
</p>

- **Problem page:** the problem on the left, a Python editor over the tests in the middle (autocomplete off, like a real interview), and the coach on the right. Drag the line between two panels to resize them, or focus it and use the arrow keys. A double click or Enter folds a panel, and so does the button in its corner. Sizes are remembered.
- **Tests:** **Run tests** sits on the results' own bar, and Ctrl/Cmd+Enter does the same from the editor. Failed tests come first, and the first one is open: its input, what was expected and what your code gave, each on its own line. For a class, the input is the steps that led to the check.
- **Your input:** a tab beside the tests that runs any lines you type after your code and shows the last one's value and anything printed. It starts with the call from the first test, and it isn't counted as a test run.
- **Finding a problem:** search by title, topic or company, or filter by topic, kind, difficulty and company. The topics on the left show how many you've solved in each. Filters are kept in the address, so a filtered list can be bookmarked, and **All problems** goes back to it. A company is named only where a public source reports a question like it, and its filter shows once a problem names one.
- **Python runs in your browser** through Pyodide, which is bundled locally, so code never leaves your machine. A run that goes past 8 seconds is stopped, which catches infinite loops. **Run tests** turns on once Python has loaded, and if it can't load, the page says so and offers **Try again**.
- **44 original problems:**
  - 15 multi-part builds where each part unlocks the next: a cache with expiry and stats, a versioned config store, a fault-tolerant work queue, a request limiter, a usage bill, a payment matcher, a store with nested undo, a path walker with shortcuts, a reader that resumes where it stopped, a line-up board game, a credit ledger, a tiny database, a spreadsheet, a storage format that survives a power cut, and a site crawler.
  - 29 pattern drills: hashing, strings, sliding window, two pointers, stacks, linked lists, heaps, tries, prefix sums, binary search, intervals, trees, grids and graphs, backtracking and dynamic programming. Most end with a test too big for the slow approach.
  - They follow the kinds of question candidates report from big companies in public write-ups. A problem names a company only when a page that says where its reports come from supports it; the pages and their dates are in `lib/problems/sources.ts`. A report isn't a promise that you'll be asked it.
  - All statements, examples and tests are written for this app. Nothing is copied from LeetCode.
- **Coach:** a four-step hint ladder for each part (Nudge, Concept, Plan, Fix). Plan is the next step only, never the whole approach, and Fix points at what's wrong or, if nothing is wrong yet, at what's missing or too slow. The hint button climbs the ladder and costs a little XP. The coach also offers a free nudge on its own if the same test fails twice in a row, or if you pause for 90 seconds with tests failing. Each free nudge comes once per part. After one, the hint button moves on to the next step instead of repeating it. The coach's panel lists your runs and hints in the order they happened, and they're still there after a reload.
- **Interview mode:** hides the coach and starts a 45-minute timer, which turns red for the last five. The interview ends when the time is up, when every part passes, or when you press **End interview** (it asks first). Then a summary above the problem shows which parts passed and how far in (or that they had passed before you started), how many times you ran the tests, and whether you had seen hints before you started. The coach comes back and your code stays. The summary isn't saved, so a reload clears it.
- **Replays:** some problems have a short replay you can watch from the list or the problem's **Watch a replay** button. An attempt gets typed into the editor, the real tests run in your browser, and the coach's hints show up as they would in a session. The built-in replays are scripted and use each problem's written hints; a recording of a real session with live hints replaces the scripted one for that problem (see below). Controls along the bottom pause it, move one step back or forward, and let you drag to any moment, with marks where the tests ran and the hints came. The code, test results, hints and history always match the moment you're on. Moving by hand pauses the replay. Your own code, results and hints are put aside while you watch and come back when you press **Exit replay**.
- **Progress:** XP, levels, a daily streak (with one free miss a week) and a list of topics that counts the problems you've solved in each and marks the ones where you needed hints. The home page suggests a problem from the topics you've tried and not solved, or needed the most hints in. It's all stored in your browser's localStorage, and progress saved while the app was called prep-coach still loads.
- **Look:** warm charcoal in the dark theme and warm paper in the light one, each with its own palette and a matching editor theme. Coral is for things you press, and indigo is only ever the coach. Bricolage Grotesque for text and JetBrains Mono for code, both self-hosted at build time, so the demo makes no font requests, with Dart the paper airplane as the mascot and favicon. [DESIGN.md](DESIGN.md) has the colors, type, components and wording to follow when adding a screen.
- **Works on phones:** a bar along the bottom switches between the problem, code, tests and coach, so each gets the whole screen. The code view keeps the score, the run button and the first failure under the editor. A badge says when the coach has something new, and a replay switches panels by itself, with its controls always in reach under them. Buttons are at least 44px tall to tap.

## How live hints work (your Claude plan, no API key)

When [Claude Code](https://claude.com/claude-code) is installed and signed in on the same computer, the app's local server asks it for each hint with `claude -p`. That uses your Claude plan, not an API key.

- The server checks for Claude Code when a page asks for the coach, and again every few minutes, so installing it later works without a restart. The coach panel says which hint source is active.
- The call runs with no tools, no MCP servers and no saved session. It also removes `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN` from the child process, so it can't fall back to API billing by accident.
- The prompt includes your code, how the last run went (failing tests, an error that stopped the code, or the time limit), the hints you already have and the written ladder up to the step you asked for, with instructions to give one hint at that step and never the solution. The reference solution goes along only for Plan and Fix. Your code and the run's output are marked as data, so a comment in the code can't give the coach orders.
- Each reply is checked before you see it. One that looks like a code dump, uses lines or library names from the reference solution, or spells out the whole recipe is thrown away and replaced with the written hint. The check can't catch every way to describe an answer in plain words, so the prompt's rules do most of the work.
- Live hints are only for the app's own page on this computer: a request from another site, or one that isn't to localhost, is refused. Hints are written one at a time, at most two wait their turn and at most 12 start in a minute. Leaving the page stops the hint it asked for.
- If Claude Code isn't installed, hits a usage limit, takes over a minute or errors, you get the written hint for that step instead, with a short note.

Settings go in `.env.local` (see `.env.example`):

| Setting | What it does |
| --- | --- |
| `HINT_SOURCE` | `claude-code` (default) or `written` to use only the hints written ahead |
| `CLAUDE_HINT_MODEL` | Optional model name passed to `claude --model` |
| `CLAUDE_BIN` | Path to the `claude` command if it isn't on your PATH |

**Keep the hint route local.** It runs a command on the machine that serves the app, using your Claude sign-in. The dev and start scripts bind to 127.0.0.1 for that reason. Don't host this server publicly with `HINT_SOURCE=claude-code`. On Vercel the app switches to written hints automatically.

## Recording a replay

A recorded replay shows the live coach at work, so the public demo can show real Claude hints without calling Claude.

1. Run the app locally with Claude Code signed in, and open a problem that has a replay with `?record` on the end, like http://127.0.0.1:3000/practice/merge-windows?record.
2. Solve it the way you normally would: type, run the tests, ask for hints. Pauses longer than 3 seconds are shortened.
3. Press **Save recording**. It downloads `<problem-id>.json`.
4. Save the file in `lib/replays/recorded/`, import it in `lib/replays/index.ts` and add it to `RECORDED`. It takes the place of that problem's scripted replay and is labeled as a recording.

`npm run test:problems` checks every replay: the last run must pass all the tests and every earlier run must fail.

## Public demo (static, written hints)

Anthropic doesn't allow third-party apps to offer claude.ai sign-in to other people, so a public site can't use visitors' Claude plans (a page inside Claude can: see [the live coach page](#the-live-coach-page)), and the hint route can't be hosted. The public demo is a static build of the same app instead:

- It's the same pad, problems, Python runner, XP and streaks. Python still runs in the visitor's browser.
- There's no server, so the coach gives the hints written ahead for each step, and the coach's panel and the home page say so.
- An address that isn't a page gets the app's own "There's no page here", with a way back to the list.
- `npm run build:demo` sets `STATIC_EXPORT=1`, which makes `next build` write a plain static site to `out/` and leaves the `/api` routes out. `BASE_PATH` sets the folder it's served from (GitHub Pages serves this repo under `/whiteboard`).

```bash
BASE_PATH=/whiteboard npm run build:demo
BASE_PATH=/whiteboard npm run demo      # http://127.0.0.1:3001/whiteboard/
```

`.github/workflows/pages.yml` publishes it to https://chasechipres.github.io/whiteboard/ on each push to `main`. A fork needs one setting first: **Settings > Pages > Build and deployment > Source: GitHub Actions**.

An optional "bring your own Anthropic API key" setting, kept in the visitor's browser, is still an idea and isn't built.

### The live coach page

[Whiteboard live coach](https://claude.ai/artifact/MBa3khqjmSqYHX2zAomfZv) is the same app as a page inside Claude (an artifact), where Claude writes the hints on the account of whoever has the page open. Where it can't, you get the written ones. It's built from this repo; [`claude-page/`](claude-page/) has its own part and how to build, check and publish it.

## Checks

```bash
npm run typecheck
npm test                # unit tests, then every reference solution against its tests
npm run test:unit       # just the unit tests in tests/ (node:test, no extra packages)
npm run test:problems   # just the problem check: each solution passes, no starter finishes a part, and every replay checks out
npm run build
npm run build:demo && npm run test:e2e   # clicks through the static demo in Chromium (Playwright), on desktop and a 360px phone
node claude-page/build.mjs && node claude-page/check/run.mjs   # builds the live coach page and clicks through it, without a browser
```

The unit tests cover the guard that throws away hints that say too much, the hint prompt, what the hint route accepts and when it falls back, the `claude -p` wrapper (against a stand-in for the CLI), the Python runner when loading fails or a run takes too long, XP, streak, attempt and saved-hint rules, how an interview ends and what its summary says, what a failed test and the input tab report (in the same Python the browser runs), panel sizes, list filters, the contrast of every text color in both themes, the shape of every problem (four written hints per part, a Plan hint that stays one step, unique test names, a reference solution on disk), that company names come with a dated public source, and a check that only the hint route reads `solutions/`.

For the browser check, install Chromium once with `npx playwright install chromium`. The phone part (`e2e/mobile.spec.ts`) checks that the home page, a problem's panels and a replay stay as wide as the screen, and that the main buttons are tall enough to tap. The desktop part also checks both themes (and that a light page never starts dark), failed tests' details, the input tab, resizing and folding, the filters and that a failing run doesn't make a problem page taller than the window, and plays interviews to the end with the clock moved forward. `e2e/catalog.spec.ts` runs every reference solution and starter in Chromium's own Python, which has less room than Node's: each solution has to pass in half the app's time limit. CI's `demo` job builds the demo and runs the same check on every pull request.

The pictures in `docs/` come from the demo too. `npm run build:demo && npm run screenshots` saves the screenshots in `docs/screenshots/`, in both themes (the iPhone 15 ones in `docs/screenshots/mobile/`), and turns a recorded replay into `docs/replay.gif` (needs ffmpeg). On GitHub, the **screenshots** workflow does the same on pull requests that change the look, and a run by hand with **commit** ticked commits the new pictures to that branch. The same run saves every screen at five phone sizes, portrait and sideways, with a report per phone of anything wider than the screen or smaller than a 44px tap target, as the **mobile-audit** download on the run's page, and the states not pictured here, in both themes, as **looks**.

## Contributing

Changes go through a branch and a squash-merged pull request, with no Claude attribution in commits or PRs, and the README updated in the same commit. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps, and [CLAUDE.md](CLAUDE.md) has the same rules for Claude Code. It also says how Claude Code should test, report progress and treat other agents, and brings in [Ponytail](https://github.com/DietrichGebert/ponytail)'s rules for keeping changes small.

- `npm install` turns on the git hooks in `.githooks/`: commit-msg refuses Claude attribution (Co-Authored-By Claude lines, "Generated with Claude Code" lines, session links) and an Anthropic noreply author or committer, and pre-commit refuses secrets and runs the typecheck, unit tests and problem tests when code is staged. Without `npm install`, turn the hooks on with `git config core.hooksPath .githooks`.
- GitHub Actions runs the same checks plus the build and the demo check on every pull request. `pr-text` checks the PR title and description, and every commit on the branch (message, author and committer), for attribution, after removing the footer Claude's cloud sessions add to a description by themselves. The pre-push hook checks the commits first; by hand it's `sh .githooks/check-commits origin/main HEAD`.
- `.claude/settings.json` turns Claude Code's attribution off and adds two hooks: one flags code changes with no README change, and one blocks `gh pr create` until README.md has changed on the branch.

## Layout

| Path | What's there |
| --- | --- |
| `app/` | Pages and the `/api/hint` and `/api/coach` routes |
| `components/` | The problem page (`Pad.tsx`) and its panels, the home page, the theme switch, icons and the Dart mascot |
| `lib/problems/` | Problem statements, tests and hint ladders, and `sources.ts` with the public pages behind each company name |
| `solutions/` | Reference solutions. These are read only by the server for hints and never sent to the browser |
| `public/runner/` | The Pyodide worker and the Python test harness |
| `tests/` | Unit tests for the coach, progress rules and problem data |
| `lib/coach.ts`, `lib/hintHandler.ts` | The coach's prompt and guard, and what the hint route does with a request |
| `lib/claudeCode.ts` | The `claude -p` wrapper |
| `lib/theme.ts`, `lib/panes.ts`, `lib/catalog.ts` | The light and dark choice, panel sizes, and the list's search and filters |
| `lib/site.ts` | Demo-build switches: demo mode and the base path |
| `lib/replays/` | Replays: the scripted ones, recorded ones, the typing animation and the player that pauses, steps and scrubs |
| `e2e/` | Playwright checks for the static demo |
| `claude-page/` | The live coach page: its build, its own files and its check |
| `scripts/serve-demo.mjs` | Serves `out/` locally the way GitHub Pages does |
| `DESIGN.md` | How the app looks and talks, and what isn't settled yet |
| `.githooks/`, `.github/workflows/` | Commit hooks, CI checks and the Pages deploy |
| `.claude/` | Claude Code settings and hooks for this repo |
