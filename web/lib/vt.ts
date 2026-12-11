/** Run a DOM change inside a view transition when the browser supports it. */
export function vt(fn: () => void, cls = "vt-fade") {
  const d = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !d.startViewTransition) { fn(); return; }
  document.documentElement.classList.add(cls);
  d.startViewTransition(fn).finished.finally(() => document.documentElement.classList.remove(cls));
}
