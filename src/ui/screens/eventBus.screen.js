import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits
} from 'discord.js';

import { BaseScreen } from './baseScreen.js';
import { IDS } from '../components/ids.js';

const SCREEN_MARKER = 'discordos:screen:event-bus';

function icon(level) {
  if (level === 'error') return '🔴';
  if (level === 'warn') return '🟠';
  if (level === 'info') return '🔵';
  if (level === 'debug') return '⚪';
  return '🔵';
}

export class EventBusScreen extends BaseScreen {
  constructor() {
    super({ id: 'event-bus', channelName: 'event-bus' });
  }

  async render(ctx, guild) {
    const { logger, eventBus } = ctx;

    const channel = await this.ensureTextChannel(ctx, guild, this.channelName);
    if (!channel) return;

    const events = eventBus.list(guild.id).slice(0, 20);

    const lines =
      events.length === 0
        ? ['No events yet.']
        : events.map((e) => {
            const t = `<t:${Math.floor(e.ts / 1000)}:T>`;
            const lvl = icon(e.level);
            const src = e.source ? ` **[${e.source}]**` : '';
            const msg = e.message ?? 'Event';
            return `${lvl} ${t}${src} — ${msg}`;
          });

    const embed = new EmbedBuilder()
      .setTitle('📡 DiscordOS Event Bus')
      .setDescription(lines.join('\n'))
      .addFields({ name: 'Last Update', value: `<t:${Math.floor(Date.now() / 1000)}:T>`, inline: true })
      .setFooter({ text: `State-driven system • live event bus • ${SCREEN_MARKER}` })
      .setTimestamp();

    const controls = [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(IDS.EVB_REFRESH).setLabel('Refresh').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(IDS.EVB_CLEAR).setLabel('Clear').setStyle(ButtonStyle.Danger)
      )
    ];

    let screenMessage = null;
    try {
      const recent = await channel.messages.fetch({ limit: 20 });
      screenMessage =
        recent.find((m) => (m.embeds?.[0]?.footer?.text ?? '').includes(SCREEN_MARKER)) ||
        recent.first() ||
        null;
    } catch (err) {
      logger?.warn({ err }, 'EventBusScreen: message fetch failed');
    }

    try {
      if (screenMessage) {
        await screenMessage.edit({ embeds: [embed], components: controls });
      } else {
        await channel.send({ embeds: [embed], components: controls });
      }
    } catch (err) {
      logger?.error({ err }, 'EventBusScreen: send/edit failed');
    }
  }

  async ensureTextChannel(ctx, guild, channelName) {
    const { logger } = ctx;

    const existing = guild.channels.cache.find(
      (c) => c.name === channelName && c.type === ChannelType.GuildText
    );
    if (existing) return existing;

    const me = guild.members.me;
    if (!me) return null;

    const perms = me.permissions;
    if (!perms.has(PermissionFlagsBits.ViewChannel) || !perms.has(PermissionFlagsBits.ManageChannels)) {
      logger?.warn({ guildId: guild.id, channelName }, 'EventBusScreen: missing perms to create channel');
      return null;
    }

    try {
      return await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        reason: 'DiscordOS: ensure event bus screen channel'
      });
    } catch (err) {
      logger?.error({ err, guildId: guild.id, channelName }, 'EventBusScreen: channel create failed');
      return null;
    }
  }
}
