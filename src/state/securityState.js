export class SecurityState {
  constructor() {
    this.secureByGuild = new Map(); // guildId -> boolean
  }

  isSecure(guildId) {
    return this.secureByGuild.get(guildId) === true;
  }

  setSecure(guildId, value) {
    this.secureByGuild.set(guildId, Boolean(value));
  }

  toggle(guildId) {
    const next = !this.isSecure(guildId);
    this.setSecure(guildId, next);
    return next;
  }
}
