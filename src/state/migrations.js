import { STATE_SCHEMA_VERSION } from './schema.js';

export function migrateSnapshot(snapshot) {
  if (!snapshot) throw new Error('No snapshot to migrate');

  const from = snapshot.version ?? 0;
  if (from === STATE_SCHEMA_VERSION) return snapshot;

  // Future: apply step-by-step migrations here
  // for now: refuse unknown versions to avoid silent corruption
  throw new Error(`Unsupported snapshot version: ${from} (expected ${STATE_SCHEMA_VERSION})`);
}
