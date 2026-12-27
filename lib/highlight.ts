// Colors a few lines of Python for the home page's preview, without loading the editor.
export type Token = { text: string; kind?: "keyword" | "string" | "number" | "comment" };

const PATTERN =
  /("""[^]*?"""|"[^"\n]*"|'[^'\n]*')|(#.*)|\b(def|class|return|for|while|in|if|elif|else|not|and|or|from|import|is|None|True|False|self|pass|break|continue|lambda|yield|try|except|with|as)\b|\b(\d[\d_.]*)\b/g;
const KINDS = ["string", "comment", "keyword", "number"] as const;

export function highlight(code: string): Token[] {
  const tokens: Token[] = [];
  let at = 0;
  for (const m of code.matchAll(PATTERN)) {
    if (m.index > at) tokens.push({ text: code.slice(at, m.index) });
    tokens.push({ text: m[0], kind: KINDS[m.slice(1).findIndex((g) => g !== undefined)] });
    at = m.index + m[0].length;
  }
  if (at < code.length) tokens.push({ text: code.slice(at) });
  return tokens;
}
