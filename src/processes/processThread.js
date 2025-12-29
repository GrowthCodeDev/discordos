import { ChannelType } from 'discord.js';

export class ProcessThread {
  constructor({ client, logger }) {
    this.client = client;
    this.logger = logger;
  }

  async createThread({ guildId, parentChannelId, name, reason }) {
    const guild = this.client.guilds.cache.get(guildId);
    if (!guild) throw new Error('Guild not found');

    const parent = guild.channels.cache.get(parentChannelId);
    if (!parent || parent.type !== ChannelType.GuildText) {
      throw new Error('Parent channel not found or not a text channel');
    }

    const thread = await parent.threads.create({
      name,
      reason: reason ?? 'DiscordOS process thread',
      autoArchiveDuration: 60 // minutes
    });

    return thread;
  }

  async log(threadId, content) {
    try {
      const thread = await this.client.channels.fetch(threadId);
      if (!thread?.isThread()) return;
      await thread.send({ content });
    } catch (err) {
      this.logger?.warn({ err, threadId }, 'ProcessThread log failed');
    }
  }

  async close(threadId, reason = 'Process finished') {
    try {
      const thread = await this.client.channels.fetch(threadId);
      if (!thread?.isThread()) return;

      // Archive (close)
      await thread.setArchived(true, reason);
    } catch (err) {
      this.logger?.warn({ err, threadId }, 'ProcessThread close failed');
    }
  }
}
