import React from "./react.js";
/** "/practice/x?replay=1" on the site is "#watch-x" here. */
export const viewFor = (href) => {
  const m = /^\/practice\/([\w-]+)(\?replay)?/.exec(href);
  return m ? (m[2] ? "watch-" : "practice-") + m[1] : "home";
};
export default function Link({ href, children, ...rest }) {
  const name = viewFor(href);
  const onClick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("wb-go", { detail: name }));
  };
  return React.createElement("a", { href: "#" + name, onClick, ...rest }, children);
}
