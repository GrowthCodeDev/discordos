import { envStr } from '../bootstrap/env.js';

export function getTargetGuildIds() {
  // Comma-separated: "123,456"
  const raw = envStr('DISCORD_TARGET_GUILDS', '').trim();
  if (!raw) return null;

  const ids = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return ids.length ? ids : null;
}

export function isGuildAllowed(guildId) {
  const targets = getTargetGuildIds();
  if (!targets) return true;
  return targets.includes(guildId);
}
