// A small stand-in for a browser page: enough for React to draw into, click and type. It knows no layout or styles.
export class Ev {
  constructor(type, init = {}) {
    Object.assign(this, { bubbles: true, cancelable: true, button: 0, detail: 0, timeStamp: Date.now() }, init);
    this.type = type;
    this.defaultPrevented = false;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.stopped = true; }
  getModifierState() { return false; }
}

class Target {
  listeners = [];
  addEventListener(type, f, options) {
    this.listeners.push({ type, f, capture: typeof options === "object" ? Boolean(options?.capture) : Boolean(options) });
  }
  removeEventListener(type, f) { this.listeners = this.listeners.filter((l) => l.type !== type || l.f !== f); }
  fire(event, capture) {
    event.currentTarget = this;
    for (const l of [...this.listeners]) {
      if (l.type === event.type && l.capture === capture) (l.f.handleEvent ?? l.f).call(this, event);
    }
  }
  dispatchEvent(event) {
    event.target ??= this;
    const path = [];
    for (let n = this; n; n = n.parentNode ?? (n === document ? window : null)) path.push(n);
    for (const n of [...path].reverse()) if (!event.stopped) n.fire(event, true);
    for (const n of path) if (!event.stopped) n.fire(event, false);
    return !event.defaultPrevented;
  }
}

const TEXT = 3;
const COMMENT = 8;

export class Node extends Target {
  childNodes = [];
  parentNode = null;
  constructor(nodeType, nodeName) {
    super();
    this.nodeType = nodeType;
    this.nodeName = nodeName;
  }
  get ownerDocument() { return this === document ? null : document; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes.at(-1) ?? null; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get nextSibling() {
    const siblings = this.parentNode?.childNodes;
    return siblings?.[siblings.indexOf(this) + 1] ?? null;
  }
  get isConnected() { return document.contains(this); }
  insertBefore(child, before) {
    child.parentNode?.removeChild(child);
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length;
    if (at < 0) throw new Error("not a child");
    this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    return child;
  }
  appendChild(child) { return this.insertBefore(child, null); }
  removeChild(child) {
    const at = this.childNodes.indexOf(child);
    if (at < 0) throw new Error("not a child");
    this.childNodes.splice(at, 1);
    child.parentNode = null;
    return child;
  }
  remove() { this.parentNode?.removeChild(this); }
  replaceChildren(...children) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    for (const child of children) this.appendChild(child);
  }
  contains(node) {
    for (let n = node; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  compareDocumentPosition() { return 4; }
  getRootNode() { return document; }
  get textContent() {
    if (this.nodeType === TEXT) return this.data;
    return this.nodeType === COMMENT ? "" : this.childNodes.map((c) => c.textContent).join("");
  }
  set textContent(value) {
    if (this.nodeType === TEXT) this.data = String(value);
    else this.replaceChildren(...(value === "" || value == null ? [] : [text(value)]));
  }
  get nodeValue() { return this.data ?? null; }
  set nodeValue(value) { this.data = value; }
}

export class El extends Node {
  at = new Map();
  scrollTop = 0;
  scrollHeight = 0;
  clientHeight = 0;
  offsetWidth = 400;
  offsetHeight = 300;
  current = "";
  constructor(tag, ns = "http://www.w3.org/1999/xhtml") {
    super(1, ns.endsWith("xhtml") ? tag.toUpperCase() : tag);
    this.tagName = this.nodeName;
    this.localName = tag;
    this.namespaceURI = ns;
    this.style = {
      setProperty(name, value) { this[name] = value; },
      removeProperty(name) { delete this[name]; },
    };
    this.dataset = new Proxy({}, {
      get: (_, key) => this.at.get(`data-${String(key)}`),
      set: (_, key, value) => { this.at.set(`data-${key}`, String(value)); return true; },
    });
    this.classList = {
      add: (name) => { this.className = [...new Set([...this.classes, name])].join(" "); },
      remove: (name) => { this.className = this.classes.filter((c) => c !== name).join(" "); },
      contains: (name) => this.classes.includes(name),
    };
  }
  get classes() { return this.className.split(/\s+/).filter(Boolean); }
  setAttribute(name, value) { this.at.set(name, String(value)); }
  setAttributeNS(_, name, value) { this.setAttribute(name, value); }
  getAttribute(name) { return this.at.get(name) ?? null; }
  hasAttribute(name) { return this.at.has(name); }
  removeAttribute(name) { this.at.delete(name); }
  get className() { return this.at.get("class") ?? ""; }
  set className(value) { this.at.set("class", value); }
  get id() { return this.at.get("id") ?? ""; }
  set id(value) { this.at.set("id", value); }
  get value() { return this.current; }
  set value(value) { this.current = String(value); }
  get type() { return this.at.get("type") ?? (this.localName === "input" ? "text" : ""); }
  set type(value) { this.at.set("type", value); }
  get options() { return all(this, (e) => e.localName === "option"); }
  get disabled() { return this.at.has("disabled"); }
  get hidden() { return this.at.has("hidden"); }
  focus() { document.activeElement = this; }
  blur() { document.activeElement = document.body; }
  click() { this.dispatchEvent(new Ev("click", { detail: 1 })); }
  scrollIntoView() {}
  scrollTo() {}
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 400, bottom: 300, width: 400, height: 300 }; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  querySelectorAll(selector) { return all(this, matcher(selector)); }
  matches(selector) { return matcher(selector)(this); }
  closest(selector) {
    for (let n = this; n?.nodeType === 1; n = n.parentNode) if (n.matches(selector)) return n;
    return null;
  }
}

/** Every element under `root` that passes, in page order. */
export function all(root, passes) {
  return root.childNodes.flatMap((c) => (c.nodeType === 1 ? [...(passes(c) ? [c] : []), ...all(c, passes)] : []));
}

/** Reads the selectors the page uses: tag, .class, #id, [attribute="value"], commas, and spaces for "inside". */
function matcher(selector) {
  const one = (part) => {
    const tag = /^[\w-]+/.exec(part)?.[0];
    const id = /#([\w-]+)/.exec(part)?.[1];
    const classes = [...part.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
    const attributes = [...part.matchAll(/\[([\w-]+)(?:="?([^\]"]*)"?)?\]/g)];
    return (e) => (!tag || e.localName === tag) && (!id || e.id === id) && classes.every((c) => e.classes.includes(c))
      && attributes.every(([, name, value]) => (value === undefined ? e.at.has(name) : e.at.get(name) === value));
  };
  const choices = selector.split(",").map((s) => s.trim().split(/\s+/).map(one));
  return (e) => choices.some((parts) => {
    if (!parts.at(-1)(e)) return false;
    let left = parts.length - 1;
    for (let n = e.parentNode; left && n?.nodeType === 1; n = n.parentNode) if (parts[left - 1](n)) left--;
    return left === 0;
  });
}

function text(data, type = TEXT) {
  const node = new Node(type, type === TEXT ? "#text" : "#comment");
  node.data = String(data);
  return node;
}

export const document = new Node(9, "#document");
document.documentElement = document.appendChild(new El("html"));
document.head = document.documentElement.appendChild(new El("head"));
document.body = document.documentElement.appendChild(new El("body"));
document.activeElement = document.body;
Object.assign(document, {
  visibilityState: "visible",
  hidden: false,
  oninput: null, // React looks for this to know that typing sends input events
  hasFocus: () => true,
  createElement: (tag) => new El(tag),
  createElementNS: (ns, tag) => new El(tag, ns),
  createTextNode: (data) => text(data),
  createComment: (data) => text(data, COMMENT),
  querySelector: (selector) => all(document, matcher(selector))[0] ?? null,
  querySelectorAll: (selector) => all(document, matcher(selector)),
  getElementById: (id) => all(document, (e) => e.id === id)[0] ?? null,
});

function store() {
  const saved = new Map();
  return {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => { saved.set(key, String(value)); },
    removeItem: (key) => { saved.delete(key); },
  };
}

export const window = new Target();
Object.assign(window, {
  window, document, Node, HTMLElement: El, Element: El, HTMLIFrameElement: class {}, CustomEvent: Ev, Event: Ev,
  location: { hash: "", search: "", pathname: "/", href: "https://page.example/" },
  localStorage: store(),
  sessionStorage: store(),
  innerWidth: 1440,
  innerHeight: 900,
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: (f) => setTimeout(() => f(Date.now()), 16),
  cancelAnimationFrame: clearTimeout,
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  getSelection: () => null,
  scrollTo() {},
  confirm() { throw new Error("the page's frame blocks confirm"); },
});
document.defaultView = window;
