// What differs from the site because this page has no server and runs in a frame.
import workerSource from "./python-worker-source.js";

export const DEMO = false;
export const REPO_URL = "https://github.com/chasechipres/whiteboard";

let workerUrl = null;
/** The Python worker, from text: a sandboxed page can't start one from another host. */
export function newPythonWorker() {
  workerUrl ??= URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
  return new Worker(workerUrl);
}

/** localStorage, or memory when the frame doesn't allow it. */
const memory = new Map();
export const storage = {
  getItem(k) { try { return window.localStorage.getItem(k) ?? memory.get(k) ?? null; } catch { return memory.get(k) ?? null; } },
  setItem(k, v) { memory.set(k, v); try { window.localStorage.setItem(k, v); } catch { /* memory only */ } },
  removeItem(k) { memory.delete(k); try { window.localStorage.removeItem(k); } catch { /* memory only */ } },
};
