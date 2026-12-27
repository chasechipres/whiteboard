// Small choices kept in the browser. Storage can be switched off or full: then a choice lasts until the page is closed.
type Kind = "localStorage" | "sessionStorage";

export function readSaved(key: string, kind: Kind = "localStorage"): string | null {
  try {
    return window[kind].getItem(key);
  } catch {
    return null;
  }
}

export function save(key: string, value: string, kind: Kind = "localStorage") {
  try {
    window[kind].setItem(key, value);
  } catch {
    // Not kept.
  }
}
