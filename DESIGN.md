# DESIGN.md

How Whiteboard looks and talks today, so a new screen matches the ones that exist. The values live in
`app/globals.css`: when one changes there, change it here in the same commit.

A quiet practice room, dark by default, with a light theme one press away. The code gets the most room. Coral is for
things you press, indigo is only ever the coach, and everything else is a warm neutral. The game parts (streak, XP,
levels) stay small.

## Color
Two palettes with the same names, each chosen for its own background. The light one isn't the dark one turned around:
in the dark theme panels are a step lighter than the page, and in the light one white panels sit on warm paper.
`tests/screens.test.ts` checks that every text color reaches 4.5:1 where it's used, in both.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#171615` | `#f6f4ef` | The page, and the browser's own bars (`BAR_COLOR` in `lib/theme.ts`) |
| `--pane` | `#1e1d1b` | `#ffffff` | Panels: side column, problem, tests, coach |
| `--editor` | `#121110` | `#fffefc` | Behind code |
| `--raise` / `--raise-hi` | `#2a2826` / `#3a3734` | `#ece8e0` / `#ddd7cb` | Default buttons, the chosen tab, empty tracks / the same on hover |
| `--line` / `--line-strong` | cream at 9% / 18% | brown at 11% / 20% | Between panels and rows / around inputs and empty circles |
| `--ink` / `--soft` / `--muted` | `#f4eee3` / `#b8b0a4` / `#988f84` | `#221e19` / `#5c554b` / `#6b6359` | Text / secondary text / labels and facts |
| `--act` / `--act-hi` / `--act-ink` | `#ff8f70` / `#ffa388` / `#24100a` | `#ff8f70` / `#ff7f5c` / `#2a110a` | The main button, focus, streak days / hover / text on it |
| `--act-text` | `#ffa78d` | `#b23c17` | Links and coral text |
| `--talk` / `--talk-bg` / `--talk-line` | `#b4b3ff` / `#26253a` | `#4f49c8` / `#eeecff` | The coach: hint labels and used steps / bubbles / their edge |
| `--ok` | `#6fd3a0` | `#0b7a50` | Passed and solved |
| `--bad` / `--bad-bg` | `#ff8088`, at 10% | `#bf1f3d` / `#fdeeee` | Failed tests, errors, the timer's last five minutes |
| `--dart`, `--dart-wing`, `--dart-tail` | `#7a76ff` `#c8c9ff` `#ff8a6b` | `#5650e8` `#a9abf7` `#ff7a59` | Dart |
| `--code-keyword`, `--code-string`, `--code-number` | `#b4b3ff` `#ffb79c` `#8bd9b1` | `#4f49c8` `#a8431f` `#0b7a50` | Code, with comments in `--muted` |

The editor can't read CSS variables, so `EDITOR_THEMES` in `components/Pad.tsx` repeats these for Monaco.

Red is for something that failed or is about to end, never for a hint, a cost or a topic to review.

**The switch** (`components/ThemeToggle.tsx`) sits at the top right on every screen. The choice is kept in this browser.
A short script in `app/layout.tsx` sets `data-theme` before the first paint, so a light page never flashes dark. Color
anything new with the tokens and both themes follow.

## Type
Bricolage Grotesque for text, JetBrains Mono for code, both self-hosted through `next/font`. Ligatures are off in code,
so `->` and `==` show as typed.

| Role | Size | Weight |
|---|---|---|
| Home's next step | 26px | 600 |
| Page title (`h1`) | 24px | 600 |
| Section title on home, "Coach" | 18px | 600 |
| Part title (`h2`) | 16px | 600 |
| Body, hints | 15px, line height 1.55 | 400 |
| Buttons, tabs, rows, `.small` | 14px | 500 / 400 |
| `.tiny`, code in results | 13px | 400 |
| Editor | 14px, line height 22px | 400 |

Two weights do the work, with 600 for titles and the main button. Counts and the timer use `tabular-nums`. Sentence
case everywhere.

## Layout and spacing
Spacing is in steps of 4px, with 2px nudges inside small controls.
- **Home:** a 272px column (streak, level, topics) and the main column, 1080px at most. First the next thing to do, then
  search and filters, then the list in two groups. A problem is one row of 46px, so 40 of them stay readable.
- **Problem page:** a 52px bar, then problem (348px), code over tests, and coach (356px). Each panel scrolls inside
  itself, so the page never gets taller than the window. An interview takes the coach away.
- **861 to 1180px:** the coach moves under the problem, so the code keeps its width.
- **Radius:** 14px for the home card, summary and bubbles, 10px for a failed test, 9px for controls, 8px for tabs.
- **Shadow:** only the toast floats, so only the toast has one.

## Components
- **Buttons** (`.btn`): 36px tall on `--raise`. One `.primary` per screen, for the thing to do next ("Keep going", "Run
  tests"). `.ghost` has no fill, for the ones used less. An icon alone needs an `aria-label` and a `title`.
- **Icons** (`components/Icon.tsx`): line icons on one 24px grid, in the color of the text around them. No emoji.
- **Problem row:** state circle (coral ring for started, filled check for solved), title and where it was reported,
  topics, a mark per part, difficulty, and a replay if there is one. The whole row opens the problem.
- **Panels** (`components/Divider.tsx`): the line between two is a `separator` you can drag, or focus and move with the arrow
  keys. Enter or a double click folds the panel; the side ones become a 44px strip with their name on it.
- **Tests:** tabs and Run share one bar on top of the results. Passed tests are one quiet line. Failed ones move to the
  top on `--bad-bg`, and the first is open with Input, Expected and Got on their own lines, or the error.
- **Your input:** a small code box and what came back, with the same Input-style rows. It never earns XP or a hint.
- **Parts:** the open part reads as plain text. Passed parts fold to one line with a check. Locked ones say when they open.
- **Coach** (`components/CoachPanel.tsx`): four steps (Nudge, Concept, Plan, Fix) with the used ones lit, then runs and
  hints in the order they happened. A hint is a bubble with Dart beside it and says which step it is and whether it
  was written ahead or live. The button at the bottom names the next step and its price.
- **Interview:** the timer sits in the top bar next to **End interview**. The summary shows above the problem when it
  ends and stays until it's closed: how it ended, one line of facts, and a row per part. Parts
  passed earlier say so. No red and no score.
- **Replay** (`components/ReplayBar.tsx`): the controls are one row along the bottom of the page, under every panel. Previous
  step, a coral play or pause button, next step, the line, where you are ("4 of 9 Writing code") and **Exit replay**. The
  line is coral up to the current moment, with a gray mark for each run and an indigo one for each hint. Stepping and
  dragging pause it. At the end, play becomes **Play again**.
- **No page here** (`app/not-found.tsx`): the brand and theme switch on top, then Dart at 64px, one line and one button,
  centered.
- **Toast:** for passing only, gone after 4 seconds. Errors stay in the results, where the person is looking.
- **Dart** (`components/Mascot.tsx`): 30px beside the name, 28px beside a hint. `calm`, and `cheer` once something is
  solved. Dart doesn't animate.

## States
- **Hover:** a step lighter (dark) or deeper (light). Nothing lifts or grows. **Press:** a button shrinks by 2%.
- **Focus:** a 2px coral outline, on keyboard focus only.
- **Working:** the button's own label changes ("Loading Python…", "Running…", "Thinking…") and it disables. No spinners.
- **Empty:** one muted sentence that says what will be here or what to press. Reset asks first.

## Words
- Sentence case, short, second person. Contractions are fine.
- The coach says "I", stays calm, and asks before it tells. It nudges toward the idea, never the answer.
- Say what a press costs or does on the button or in its `title`. Name real numbers: "Stopped after 8 seconds."
- An error says what happened, then where to look. It never blames.
- One exclamation mark, only for a win: "Solved! +20 XP". Use "…" for waiting and a real minus sign (−) for XP.
- A company is named only where a public source reports a question like it.

## Phones
Checked in CI at 360px (`e2e/mobile.spec.ts`): nothing wider than the screen, main buttons 44px tall.
- **860px and under:** the problem page shows one panel at a time, picked from the bar along the bottom: Problem, Code,
  Tests, Coach. Code keeps the score, Run and the first failure under the editor. Coach shows a count when something new
  is there. Panels don't resize or fold. On home, topics become a filter. A replay's controls sit above that bar in two
  rows, with the line across the full width.
- **480px and under:** the replay and interview buttons show just their icons, with their names kept for screen readers.
- **Sideways phones:** both bars get shorter, so the code keeps the height.
- Text boxes are 16px, because smaller ones make an iPhone zoom in.

## Motion
Color changes take 0.14s, and a new hint or toast rises a few pixels over 0.22s, all on one curve (`--ease`). Nothing
loops, nothing animates on page load, and `prefers-reduced-motion` turns all of it off.

## Never
- Anything that reads as Duolingo or CoderPad: no owl, their green, names or logos (a rule in [CLAUDE.md](CLAUDE.md)).
- A third typeface, or a color outside the tokens.
- Indigo on something that isn't the coach (code keywords are the one exception).
- Gradients, glows and shadows on panels. The one gradient fades out the code preview on home.
- Two main buttons side by side.
- A hint that shows the solution, however it's styled, or a timer outside interview mode.
- Fonts, icons or scripts from another server: the demo makes no font requests. (The editor's CDN is the exception.)
