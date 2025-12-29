import 'dotenv/config';

export function requireEnv(key) {
  const v = process.env[key];
  if (!v || String(v).trim() === '') {
    throw new Error(`Missing required env var: ${key}`);
  }
  return v;
}

export function envStr(key, fallback = undefined) {
  const v = process.env[key];
  if (v === undefined || v === null) return fallback;
  const s = String(v).trim();
  return s === '' ? fallback : s;
}

export function envInt(key, fallback) {
  const raw = process.env[key];
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  const n = Number.parseInt(String(raw), 10);
  return Number.isFinite(n) ? n : fallback;
}

export function envBool(key, fallback = false) {
  const raw = process.env[key];
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;

  const v = String(raw).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on', 'enable', 'enabled'].includes(v)) return true;
  if (['0', 'false', 'no', 'n', 'off', 'disable', 'disabled'].includes(v)) return false;

  return fallback;
}
