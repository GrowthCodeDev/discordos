export class PermissionSessionStore {
  constructor() {
    // guildId:userId -> session
    this.sessions = new Map();
  }

  _key(guildId, userId) {
    return `${guildId}:${userId}`;
  }

  get(guildId, userId) {
    return this.sessions.get(this._key(guildId, userId)) ?? {
      targetType: null, // 'user' | 'role'
      targetId: null,
      channelId: null,
      action: null // string
    };
  }

  set(guildId, userId, patch) {
    const k = this._key(guildId, userId);
    const prev = this.get(guildId, userId);
    const next = { ...prev, ...patch };
    this.sessions.set(k, next);
    return next;
  }

  clear(guildId, userId) {
    this.sessions.delete(this._key(guildId, userId));
  }
}
