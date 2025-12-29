export function createSnapshot(ctx) {
  const { store } = ctx;
  if (!store) throw new Error('ctx.store not configured');

  const guild = {};
  for (const [k, v] of store.guild.entries()) guild[k] = v;

  const meta = {};
  for (const [k, v] of store.meta.entries()) meta[k] = v;

  return {
    version: store.version,
    createdAt: Date.now(),
    data: { guild, meta }
  };
}

export function restoreSnapshot(ctx, snapshot) {
  const { store } = ctx;
  if (!store) throw new Error('ctx.store not configured');
  if (!snapshot?.data) throw new Error('Invalid snapshot');

  store.guild.clear();
  store.meta.clear();

  for (const [k, v] of Object.entries(snapshot.data.guild ?? {})) {
    store.guild.set(k, v);
  }
  for (const [k, v] of Object.entries(snapshot.data.meta ?? {})) {
    store.meta.set(k, v);
  }

  return true;
}
