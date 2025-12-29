export function shortId(id, head = 6, tail = 4) {
  if (!id) return '';
  if (id.length <= head + tail + 1) return id;
  return `${id.slice(0, head)}…${id.slice(-tail)}`;
}

export function safeStr(v, fallback = 'N/A') {
  if (v === undefined || v === null) return fallback;
  const s = String(v);
  return s.trim() === '' ? fallback : s;
}
