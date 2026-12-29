# The live coach page

[Whiteboard live coach](https://claude.ai/artifact/MBa3khqjmSqYHX2zAomfZv) is Whiteboard as a page that runs inside Claude (an artifact). It's the same app as the demo, except that Claude writes the hints, on the account of whoever has the page open. Where Claude isn't available or isn't allowed, it gives the written hints. Hints asked for from an account other than the owner's haven't been tried.

- `build.mjs` makes the page from the app's own `components/`, `lib/`, `public/runner/` and `app/globals.css`, so a change to the app reaches it with the next build.
- `claude/` is the page's own part: `index.html`, the start and the addresses (`main.js`, `link.js`), live hints (`live.js`), storage and the Python worker (`env.js`), and stand-ins for React and Monaco (`react.js`, `editor.js`).
- `check/` clicks through a built page.

## Build and check

From the repo's folder, after `npm install`:

```bash
node claude-page/build.mjs       # writes claude-page/out/
node claude-page/check/run.mjs
```

The check runs in Node 20.11 or newer, with no browser. It goes through the home list and its search, both themes, a failed test, a hint, your input, an interview and a replay's controls. It uses React in place of Preact, a plain text box in place of CodeMirror and a made-up answer from Claude, so those three and the layout need a look on the page itself.

## When the app changes

The page has no server and runs in a sandboxed frame: no `confirm`, no changing the address, and storage may be blocked. `SWAPS` in `build.mjs` replaces the few lines of the app that need those.

- The build stops if a swapped line has changed or if a file imports a package it doesn't know. Fix the swap, or add a stand-in to `claude/`.
- `components/`, `lib/problems/` and `lib/replays/` are copied whole. Add any other new `lib/` file the page needs to `files` in `build.mjs`; the check fails without it.
- A new `window.confirm`, `fetch`, `localStorage` or `window.location` in a component needs a swap too, and nothing warns you. `lib/storage.ts` already copes with blocked storage.
- `list` and `replays` in `claude/main.js` have to match `app/page.tsx`.
- `claude/index.html` has its own fonts, first theme and description, which names the number of problems.
- There's no 404 page: an unknown address opens the home list.

## Publish it

The page is updated after each merge that changes what people see.

1. Build from an up-to-date `main` and run the check.
2. Read the live page's files and compare them with a build of the commit it was last made from, so a change made on the page itself isn't lost.
3. Publish what's in `claude-page/out/` to the same artifact, keeping the paths, the title and the public sharing. Only files that differ need sending. Remove any that the build no longer makes.
4. Open the page and look at home and a problem in both themes and at phone width. Fail a test, ask for a hint, run your input, press **End interview** twice, and in a replay pause, step, drag and exit. Your own code should be back afterward.
