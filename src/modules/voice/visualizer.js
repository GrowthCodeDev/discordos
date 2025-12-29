export function collectVoiceState(guild) {
  const channels = guild.channels.cache
    .filter((c) => c.isVoiceBased?.() || c.type === 2) // 2 = GuildVoice (fallback)
    .map((c) => ({
      id: c.id,
      name: c.name,
      members: Array.from(c.members?.values?.() ?? []).map((m) => ({
        id: m.id,
        tag: m.user?.tag ?? m.displayName
      }))
    }));

  return channels;
}
