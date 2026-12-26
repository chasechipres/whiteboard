# DESIGN.md

How Whiteboard looks and talks today, so a new screen matches the ones that exist. Everything here was read from
`app/globals.css`, the components and the live demo. The values live in `app/globals.css`: when one changes there,
change it here in the same commit.

A calm, light practice room with a dark editor in it. Indigo for doing, coral for "look here", mint for done, on
warm sand. Hairline borders and soft shadows. The game parts (streak, XP, levels, skill tree) stay small and quiet.

## Color
The app is light only. The one dark area is the editor.

| Token | Value | Use |
|---|---|---|
| `--sand` | `#f8f7f3` | Page background, under a faint indigo glow top left and coral glow top right |
| `--sand-deep` | `#ebe8e0` | Empty progress dots, the edge of a part that isn't open |
| `--card` | `#ffffff` | Cards, chips, console, default buttons |
| `--ink` / `--ink-soft` | `#14152b` / `#5f6178` | Text / secondary text. `--ink` is also the toast's background |
| `--indigo` | `#4f46e5` | Main button, links, open part, solved-topic count, focus ring |
| `--indigo-dark` / `--indigo-light` / `--indigo-tint` | `#3730a3` / `#a5a8f5` / `#eef0ff` | Text on tint and button border / Dart's wing / selected tab, solved topic, bar track |
| `--coral` | `#ff7a59` | Running interview timer, topics to review, demo dot, Dart's tail, editor cursor |
| `--coral-dark` / `--coral-tint` | `#e0553a` / `#fff1ec` | Coral text / the fill behind it |
| `--mint` / `--mint-dark` / `--mint-tint` | `#10b981` / `#047857` / `#e7f8f1` | Passed and solved marks / text / fill |
| `--red` / `--red-tint` | `#e11d48` / `#fff1f3` | Failing tests and code errors only. Assertion text is `#be123c` |
| `--line` / `--line-strong` | ink at 8% / 14% | Card borders and dividers / button and topic borders |

Pair a tint with its own dark text and a 15 to 25% border of the same hue: that is how pills, notices and selected
states are built. Never red for a hint, a cost or "needs review"; that's coral.

**Editor area** (hex values in `globals.css` and the `whiteboard` theme in `components/Pad.tsx`): header `#0d0e22`,
editor `#12132a`, current line `#1a1c3a`, text `#e4e5f5`, secondary `#8487b0`. Syntax: keywords `#a9abff`, strings
`#ffb59e`, numbers and types `#7fdcb4`, comments `#7c7fa6` italic. Controls on it are white at 6% with a 12% border.

## Type
Inter for text, JetBrains Mono for code, both self-hosted through `next/font`. Ligatures are off in code, so `->`
and `==` show as typed. Sizes are in rem; px is at the default 16px.

| Role | Size | Weight | Tracking |
|---|---|---|---|
| Hero title | 1.85rem (29.6px), phones 1.55rem | 650 | -0.025em |
| Page title (`h1`) | 1.65rem (26.4px) | 650 | -0.025em |
| Section title (`h2`) | 1.05rem (16.8px) | 650 | -0.02em |
| Part title (`h3`) | 0.98rem (15.7px) | 650 | -0.01em |
| Body | 1rem, line height 1.6 | 400 | 0 |
| `.small` | 0.9rem (14.4px) | 400 | 0 |
| `.tiny` | 0.78rem (12.5px) | 400 | 0 |
| Button / small button | 0.92rem / 0.82rem | 600 | -0.005em |
| Pill | 0.7rem (11.2px), first letter capitalized | 600 | 0.01em |
| Editor | 14px, line height 22px | 400 | 0 |

Titles are small on purpose: hierarchy comes from weight and space, not size. Counts and timers use
`font-variant-numeric: tabular-nums`. Uppercase appears once, on the "Demo" label.

## Layout and spacing
There is no spacing scale in the code. Reuse these before adding a new number.
- **Home:** 1040px max, padding 32px 24px 72px. Sections start 36px apart. Card grid
  `repeat(auto-fill, minmax(280px, 1fr))` with a 14px gap; skill tree gap 8px.
- **Problem page:** problem and coach on the left (38%, at least 320px, scrolls on its own), work area on the right:
  header, editor, then console at 34% of the height. It fills the window under the top bar, and a long
  list of tests scrolls inside the console instead of making the page taller.
- **Inside things:** cards 18px, hero 30px 32px, parts 12px 14px, coach 16px, bubbles 10px 13px.
- **Radius:** 999px for chips, pills, topics and the toast; `--radius` 14px for cards; 16px coach; 12px parts and
  the hero button; 10px buttons and notices; 9px small buttons; 8px tabs, test rows and focus.
- **Shadow:** `--shadow-sm` for chips and buttons, `--shadow` for cards, `--shadow-lg` for the hero and a hovered card.
  Nothing on the dark area except the main button.

## Components
- **Top bar:** sticky, 52px, white at 88% with `saturate(180%) blur(14px)` and a hairline under it. Dart and the
  name on the left; streak, level and XP chips on the right.
- **Buttons** (`.btn`): white with a hairline border by default. One `.primary` per screen, for the thing to do next
  ("Start: …", "Run tests"): indigo gradient, `--indigo-dark` border, soft indigo shadow. `.coral` means something is
  running or recording. `.ghost` is only for the dark header. `.small` for headers. Disabled is 50% opacity.
- **Cards** (`.card.problem`): the whole card is the link. Title and pill on the first row, then progress dots,
  topics joined with " · ", then a `.tiny` source line. Solved cards get a mint border.
- **Pills:** easy is mint, medium indigo, hard coral. They label; they never act.
- **Parts:** a card with a 3px left edge: indigo open, mint done, sand locked. A locked part is 65% opacity with no
  shadow and says when it opens. Done parts get a ✓ and a mint title.
- **Coach:** Dart at 34px, "Coach", and one line saying where hints come from. Each hint is a bubble (they come back after a reload) with a square-ish
  top-left corner (4px, 14px elsewhere), a `.tiny` line naming the step and source ("Nudge · written"), then the
  hint. Its button names the next step and the price: "Hint: Concept (−4 XP)".
- **Interview summary** (`components/InterviewSummary.tsx`): a card above the problem title when an interview ends,
  scrolled into view and kept until it's closed. The heading says how it ended ("Time's up", "Solved with 12:05 left"),
  then one muted line of facts and a row per part, styled like the console's: a mint ✓ and "passed at 12 min", or `·` and
  "not passed". No red, no score. A mint border when every part passed. Its button is a plain one, since "Run tests" is
  the main button. Ending early asks first.
- **Console:** tabs "Tests 3/5" and "Output". Waiting tests show `·`, passing a mint ✓, failing a red ✗ in a
  red-tint row with the assertion in mono underneath.
- **Toast:** ink pill, centered under the bar, mint check, gone after 4 seconds. For passing only. Errors stay in
  the console, where the person is looking.
- **Dart** (`components/Mascot.tsx`): 30px top bar, 34px coach, 64px hero. Two moods: `calm`, and `cheer` once
  something is solved. Dart doesn't animate.

## States
- **Hover:** buttons rise 1px, cards 2px, with a deeper shadow; cards also get an indigo border.
- **Press:** the button drops back. **Focus:** 3px indigo ring at 25% (`--ring`), on keyboard focus only.
- **Working:** the button's own label changes ("Running…", "Thinking…") and it disables. No spinners.
- **Empty:** one muted sentence that says what will be here or what to press. Reset asks first.

## Words
- Sentence case, short, second person: "Ready for today's 15 minutes?" Contractions are fine.
- The coach says "I", stays calm, and asks before it tells. It nudges toward the idea, never the answer.
- Say what a press costs or does on the button or in its `title`. Name real numbers: "Stopped after 8 seconds."
- An error says what happened, then where to look. It never blames.
- One exclamation mark, only for a win: "Solved! +20 XP". Separate facts with " · ", use "…" for waiting and a real
  minus sign (−) for XP.

## Mobile
Phones are checked in CI at 360px (`e2e/mobile.spec.ts`): nothing wider than the screen, main buttons 44px tall, and the demo notice's link gets the same height.
- **860px and under:** the problem page becomes one column, in order: problem, coach, work area (85% of the screen's
  height). A replay scrolls to what it's acting on.
- **600px and under:** 14px side padding, full-width hero button, every button and tab at least 44px tall. The level
  bar, the word "days", the shortcut hint and the "Python 3" label go.
- **370px and 340px:** the level chip, then the word "Whiteboard", go.
- **Sideways phones:** the top bar stops being sticky, so the editor gets the height. Use `svh` for heights.

## Motion
Small and short. 0.15s for buttons, tabs and links, 0.18s for cards, plain ease. A new hint rises 6px over 0.25s. The
toast drops in over 0.3s with the one slight overshoot in the app. Nothing loops, nothing animates on page load, and
`prefers-reduced-motion` turns all of it off.

## Never
- Anything that reads as Duolingo or CoderPad: no owl, their green, names or logos (a rule in [CLAUDE.md](CLAUDE.md)).
- The old look: 2px borders and raised "3D" buttons. Pull request #13 replaced them.
- A third typeface, or a new color outside the tokens.
- Two main buttons side by side, or red to push someone along.
- A hint that shows the solution, however it's styled, or a timer outside interview mode.
- Fonts, icons or scripts from another server: the demo makes no font requests. (The editor's CDN is the exception.)

## Not settled yet
The app disagrees with itself here. Until these are decided, copy the nearest existing screen and don't spread
either version further.

| Today | Suggestion |
|---|---|
| White on the coral button is about 2.5:1, coral text on its tint 3.4:1 and the mint ✓ 2.5:1 (4.5:1 is the usual floor for text) | Ink text on coral buttons (7:1), a darker coral such as `#c2410c` for text (4.7:1), `--mint-dark` for ✓ |
| Coral marks hard problems, replays, topics to review, the streak, the demo notice and the timer. The "Hard" and "Replay" pills look the same | Keep coral for "look here" and make the Replay pill neutral |
| 🔥 and 🔒 are emoji; every other mark is a plain character or drawn | Draw both as small SVGs in the app's colors |
| "Flat buttons" in the README and CSS, but the main and coral buttons have a gradient and a colored shadow | Keep the look and call them "soft" |
| Six corner sizes from 8 to 16px | 14 for cards and the coach, 10 for buttons, parts and notices, 8 for small things |
| "Medium" on a card, "medium" on the problem page | Capitalize both |
| `app/icon.svg` and one editor guide line still use the older indigo `#4b4fd6` | Move both to `--indigo` |
| Light only, though the editor is dark | Stay light until a full dark palette is worth the upkeep |
