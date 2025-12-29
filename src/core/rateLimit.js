export function debounce(fn, waitMs = 500) {
  let t = null;

  return (...args) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), waitMs);
  };
}
