import { ChannelType, PermissionFlagsBits } from 'discord.js';

export class BaseScreen {
  constructor({ id, channelName }) {
    this.id = id;
    this.channelName = channelName;
  }

  async ensureTextChannel(ctx, guild, channelName = this.channelName) {
    const { logger } = ctx;

    const existing = guild.channels.cache.find(
      (c) => c.name === channelName && c.type === ChannelType.GuildText
    );
    if (existing) return existing;

    const me = guild.members.me;
    if (!me) return null;

    const perms = me.permissions;
    if (!perms.has(PermissionFlagsBits.ViewChannel) || !perms.has(PermissionFlagsBits.ManageChannels)) {
      logger?.warn({ guildId: guild.id, channelName }, 'BaseScreen: missing perms to create channel');
      return null;
    }

    try {
      return await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        reason: 'DiscordOS: ensure screen channel'
      });
    } catch (err) {
      logger?.error({ err, guildId: guild.id, channelName }, 'BaseScreen: channel create failed');
      return null;
    }
  }

  // override in screens
  async render(ctx, guild) {
    throw new Error('BaseScreen.render() not implemented');
  }
}
