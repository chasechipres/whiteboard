import type { Ran } from "./Pad.tsx";

/** The "Your input" tab: any lines of Python, run after the code in the editor. */
export function OwnInput({ value, onChange, ran, onRun }: { value: string; onChange: (v: string) => void; ran: Ran | null; onRun: () => void }) {
  return (
    <div className="own-input">
      <label htmlFor="own-input" className="muted small">Type any call to see what your code returns. This doesn't count as a test run.</label>
      <textarea
        id="own-input"
        value={value}
        rows={Math.min(8, value.split("\n").length)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onRun();
          }
        }}
      />
      {ran && (
        <dl className="io" role="status">
          {ran.error !== undefined ? (
            <><dt>Error</dt><dd className="got">{ran.error}</dd></>
          ) : (
            <><dt>Returned</dt><dd>{ran.value ?? "nothing to show: the last line has no value"}</dd></>
          )}
          {ran.printed && (<><dt>Printed</dt><dd>{ran.printed}</dd></>)}
        </dl>
      )}
    </div>
  );
}
