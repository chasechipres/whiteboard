/**
 * The editor states between two versions of the code, so a replay looks typed rather than pasted.
 * Keeps the shared start and end, removes the old middle in one go, then types the new middle a few
 * characters at a time. Indentation after a newline arrives in one frame, the way an editor auto-indents.
 */
export function typingFrames(from: string, to: string, chunk = 2): string[] {
  if (from === to) return [];
  let start = 0;
  while (start < from.length && start < to.length && from[start] === to[start]) start++;
  let end = 0;
  while (end < from.length - start && end < to.length - start && from[from.length - 1 - end] === to[to.length - 1 - end]) end++;

  const head = to.slice(0, start);
  const tail = to.slice(to.length - end);
  const added = to.slice(start, to.length - end);
  const frames: string[] = [];
  if (from.length - end > start) frames.push(head + tail);

  let i = 0;
  while (i < added.length) {
    const indent = /^\n[ \t]*/.exec(added.slice(i));
    const newline = added.indexOf("\n", i);
    let next = Math.min(added.length, i + chunk);
    if (indent) next = i + indent[0].length;
    else if (newline > i && newline < next) next = newline;
    i = next;
    frames.push(head + added.slice(0, i) + tail);
  }
  return frames;
}
