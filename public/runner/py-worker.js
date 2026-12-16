/* Runs Python in the browser with Pyodide. The page kills and restarts this
   worker when a run takes too long, so an infinite loop can't freeze the tab. */
importScripts("/pyodide/pyodide.js");

const ready = (async () => {
  const py = await loadPyodide({ indexURL: "/pyodide/" });
  const harness = await (await fetch("/runner/harness.py")).text();
  py.runPython(harness);
  return py;
})();

ready.then(
  () => self.postMessage({ type: "ready" }),
  (err) => self.postMessage({ type: "fatal", error: "Python failed to load: " + String(err) })
);

self.onmessage = async (event) => {
  const { id, code, tests } = event.data;
  try {
    const py = await ready;
    const runAll = py.globals.get("run_all");
    runAll(code, JSON.stringify(tests), (msg) => self.postMessage({ id, ...JSON.parse(msg) }));
    runAll.destroy();
    self.postMessage({ id, type: "done" });
  } catch (err) {
    self.postMessage({ id, type: "fatal", error: String(err) });
  }
};
