export function parsePage(customId) {
  // expected: ...:page:<n>
  const parts = String(customId).split(':');
  const i = parts.lastIndexOf('page');
  if (i === -1) return 0;
  const n = Number(parts[i + 1]);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function withPage(baseId, page) {
  return `${baseId}:page:${page}`;
}
