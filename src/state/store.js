import { STATE_SCHEMA_VERSION } from './schema.js';

export class Store {
  constructor({ logger } = {}) {
    this.logger = logger;
    this.version = STATE_SCHEMA_VERSION;

    // Basic namespaces (in-memory)
    this.guild = new Map();    // guildId -> { security, ... }
    this.meta = new Map();     // misc key/value
  }

  ensureGuild(guildId) {
    if (!this.guild.has(guildId)) {
      this.guild.set(guildId, {
        id: guildId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        security: { secureMode: false }
      });
    }
    return this.guild.get(guildId);
  }

  setSecureMode(guildId, enabled) {
    const g = this.ensureGuild(guildId);
    g.security.secureMode = Boolean(enabled);
    g.updatedAt = Date.now();
    return g.security.secureMode;
  }

  getSecureMode(guildId) {
    const g = this.ensureGuild(guildId);
    return g.security.secureMode === true;
  }

  setMeta(key, value) {
    this.meta.set(key, value);
  }

  getMeta(key, fallback = null) {
    return this.meta.has(key) ? this.meta.get(key) : fallback;
  }
}
