// The site's editor is Monaco; this page uses CodeMirror, which is lighter on phones. Colors come from the theme in Pad.
import React, { useEffect, useRef } from "./react.js";

const css = document.head.appendChild(document.createElement("style"));
const TOKENS = { keyword: ".cm-keyword,.cm-builtin", string: ".cm-string", number: ".cm-number", comment: ".cm-comment", type: ".cm-meta" };
const themes = {};
function paint({ rules, colors: c }) {
  css.textContent = [
    `.editor .CodeMirror,.editor .code-box textarea{background:${c["editor.background"]};color:${c["editor.foreground"]}}`,
    `.editor .CodeMirror-gutters{background:${c["editor.background"]};border:0}`,
    `.editor .CodeMirror-linenumber{color:${c["editorLineNumber.foreground"]}}`,
    `.editor .CodeMirror-activeline .CodeMirror-linenumber{color:${c["editorLineNumber.activeForeground"]}}`,
    `.editor .CodeMirror-activeline-background{background:${c["editor.lineHighlightBackground"]}}`,
    `.editor .CodeMirror-selected,.editor .CodeMirror-focused .CodeMirror-selected{background:${c["editor.selectionBackground"]}}`,
    `.editor .CodeMirror-cursor{border-left:2px solid ${c["editorCursor.foreground"]}}`,
    ...rules.filter((r) => TOKENS[r.token]).map((r) => `${TOKENS[r.token].split(",").map((t) => ".editor .cm-s-default " + t).join(",")}{color:#${r.foreground}${r.fontStyle ? ";font-style:" + r.fontStyle : ""}}`),
  ].join("\n");
}
const monaco = { editor: { defineTheme(name, theme) { themes[name] = theme; } }, KeyMod: { CtrlCmd: 0 }, KeyCode: { Enter: 0 } };

export default function Editor({ value, onChange, onMount, beforeMount, options, theme }) {
  const box = useRef(null), ed = useRef(null), quiet = useRef(false), change = useRef(onChange);
  change.current = onChange;
  useEffect(() => {
    beforeMount?.(monaco);
    let runKey = null;
    const run = () => runKey?.();
    if (window.CodeMirror) {
      const cm = window.CodeMirror(box.current, {
        value, mode: "python", lineNumbers: true, indentUnit: options.tabSize, tabSize: options.tabSize, indentWithTabs: false, styleActiveLine: true,
        readOnly: options.readOnly, inputStyle: "contenteditable", screenReaderLabel: "Your Python code",
        extraKeys: { "Ctrl-Enter": run, "Cmd-Enter": run, Tab: (c) => (c.somethingSelected() ? c.indentSelection("add") : c.replaceSelection(" ".repeat(options.tabSize))), "Shift-Tab": "indentLess", Esc: (c) => c.getInputField().blur() },
      });
      cm.on("change", () => { if (!quiet.current) change.current?.(cm.getValue()); });
      ed.current = {
        get: () => cm.getValue(),
        set(next) {
          // Replace only what changed, so a replay types in place instead of jumping to the top.
          const now = cm.getValue();
          let a = 0, z = 0;
          while (a < now.length && a < next.length && now[a] === next[a]) a++;
          while (z < now.length - a && z < next.length - a && now[now.length - 1 - z] === next[next.length - 1 - z]) z++;
          cm.replaceRange(next.slice(a, next.length - z), cm.posFromIndex(a), cm.posFromIndex(now.length - z));
          cm.scrollIntoView(cm.posFromIndex(next.length - z), 40);
        },
        readOnly: (on) => cm.setOption("readOnly", on),
      };
      const seen = new ResizeObserver(() => cm.refresh());
      seen.observe(box.current);
      ed.current.stop = () => seen.disconnect();
    } else {
      const t = box.current.appendChild(document.createElement("textarea"));
      t.value = value; t.spellcheck = false; t.readOnly = options.readOnly; t.setAttribute("aria-label", "Your Python code");
      t.addEventListener("input", () => change.current?.(t.value));
      t.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run(); });
      ed.current = { get: () => t.value, set: (v) => { t.value = v; }, readOnly: (on) => { t.readOnly = on; }, stop() {} };
    }
    onMount?.({ addCommand: (_keys, fn) => { runKey = fn; } }, monaco);
    return () => { ed.current.stop(); box.current?.replaceChildren(); };
  }, []);
  useEffect(() => { if (themes[theme]) paint(themes[theme]); }, [theme]);
  useEffect(() => {
    if (!ed.current || ed.current.get() === value) return;
    quiet.current = true; ed.current.set(value); quiet.current = false;
  }, [value]);
  useEffect(() => { ed.current?.readOnly(options.readOnly); }, [options.readOnly]);
  return React.createElement("div", { ref: box, className: "code-box" });
}
