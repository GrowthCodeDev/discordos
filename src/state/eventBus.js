export class EventBus {
  constructor({ limit = 30 } = {}) {
    this.limit = limit;
    this.eventsByGuild = new Map(); // guildId -> array
  }

  push(guildId, evt) {
    if (!this.eventsByGuild.has(guildId)) this.eventsByGuild.set(guildId, []);
    const list = this.eventsByGuild.get(guildId);

    list.unshift({
      ts: Date.now(),
      ...evt
    });

    if (list.length > this.limit) list.length = this.limit;
  }

  list(guildId) {
    return this.eventsByGuild.get(guildId) ?? [];
  }
}
