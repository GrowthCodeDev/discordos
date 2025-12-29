export function getKernelHealth(ctx) {
  const pingRaw = ctx.client.ws?.ping ?? -1;
  const ping = pingRaw >= 0 ? Math.round(pingRaw) : null;

  return {
    user: ctx.client.user?.tag ?? 'Unknown',
    guilds: ctx.client.guilds.cache.size,
    ping,
    uptimeSec: Math.floor(process.uptime())
  };
}
