import type { Problem } from "./types.ts";

/** The text of the call that starts at `from`, up to its closing bracket. */
function call(text: string, from: number) {
  let depth = 0;
  let quote = "";
  for (let i = text.indexOf("(", from); i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c) && --depth === 0) return text.slice(from, i + 1);
  }
  return text.slice(from);
}

/** What the "Your input" tab starts with: the call from the part's first test, ready to change and run. */
export function startingInput(problem: Problem, part: number): string {
  const { code } = problem.parts[part].tests[0];
  const fn = problem.starter.match(/^def (\w+)\(/m)?.[1];
  const at = fn ? code.indexOf(`${fn}(`) : -1;
  if (at >= 0) return call(code, at);
  // A class: keep the steps up to the first check, and end on the value it checks.
  const lines: string[] = [];
  for (const line of code.split("\n")) {
    const check = line.match(/^assert (.+?) (?:==|is) /);
    lines.push(check ? check[1] : line);
    if (check) break;
  }
  return lines.join("\n");
}
