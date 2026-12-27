/* Runs Python in the browser with Pyodide. The page kills and restarts this
   worker when a run takes too long, so an infinite loop can't freeze the tab. */
// The site can be served under a base path (like /whiteboard on GitHub Pages), so find it from this file's URL.
const base = self.location.pathname.replace(/\/runner\/py-worker\.js$/, "");
importScripts(`${base}/pyodide/pyodide.js`);

const ready = (async () => {
  const py = await loadPyodide({ indexURL: `${base}/pyodide/` });
  const harness = await (await fetch(`${base}/runner/harness.py`)).text();
  py.runPython(harness);
  return py;
})();

ready.then(
  () => self.postMessage({ type: "ready" }),
  (err) => self.postMessage({ type: "fatal", error: "Python failed to load: " + String(err) })
);

self.onmessage = async (event) => {
  const { id, code, tests, input } = event.data;
  try {
    const py = await ready;
    const run = py.globals.get(tests ? "run_all" : "run_input");
    run(code, tests ? JSON.stringify(tests) : input, (msg) => self.postMessage({ id, ...JSON.parse(msg) }));
    run.destroy();
    self.postMessage({ id, type: "done" });
  } catch (err) {
    self.postMessage({ id, type: "fatal", error: String(err) });
  }
};
