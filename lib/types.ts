export type HintLevel = 1 | 2 | 3 | 4;

export const HINT_LEVEL_NAMES: Record<HintLevel, string> = {
  1: "Nudge",
  2: "Concept",
  3: "Plan",
  4: "Fix",
};

export type TestCase = {
  /** Shown in the tests panel. */
  name: string;
  /** Python run after the user's code, in a copy of its namespace. Fails on any exception. */
  code: string;
};

export type Part = {
  title: string;
  /** Markdown-ish plain text shown in the prompt panel. */
  prompt: string;
  tests: TestCase[];
  /** The written-ahead hint ladder: nudge, concept, plan, fix. Used when Claude Code isn't available. */
  hints: [string, string, string, string];
};

export type Problem = {
  id: string;
  title: string;
  kind: "classic" | "multipart";
  difficulty: "easy" | "medium" | "hard";
  /** Skill-tree branches this problem trains. */
  topics: string[];
  /** Where the theme comes from. Statements here are original, never copied. */
  inspiredBy?: string;
  /** Companies a public source says asked something like this, like ["OpenAI"]. Shown in the list and as a filter. */
  reportedAt?: string[];
  intro: string;
  starter: string;
  parts: Part[];
};

/** What the browser gets: no reference solution. */
export type PublicProblem = Problem;

export type TestResult = {
  name: string;
  part: number;
  passed: boolean;
  error?: string;
  /** What went in: a function's arguments, or the steps on an object. Set on a failure. */
  input?: string;
  /** Both sides of the check that failed, as Python shows them. */
  expected?: string;
  got?: string;
};

export type HintRequest = {
  problemId: string;
  part: number;
  level: HintLevel;
  code: string;
  results: TestResult[];
  /** The error that stopped the code before any test ran, like a syntax error. */
  compileError?: string;
  /** The run was stopped at the time limit, so results holds only the tests that finished. */
  timedOut?: boolean;
  /** Hints already shown for this part, oldest first, so the coach doesn't repeat itself. */
  earlierHints?: string[];
  trigger: "button" | "repeat-fail" | "idle";
};

export type HintResponse = {
  hint: string;
  level: HintLevel;
  source: "claude-code" | "written";
  note?: string;
};
