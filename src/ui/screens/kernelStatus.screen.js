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

const SCREEN_MARKER = 'discordos:screen:kernel-status';

export class KernelStatusScreen extends BaseScreen {
  constructor() {
    super({
      id: 'kernel-status',
      channelName: 'kernel-status'
    });
  }

  async render(ctx, guild) {
    const { client, logger } = ctx;

    const secureMode = ctx.securityState?.isSecure(guild.id) ?? false;

    const uptimeSec = Math.floor(process.uptime());
    const pingRaw = client.ws?.ping ?? -1;
    const ping = pingRaw >= 0 ? `${Math.round(pingRaw)} ms` : 'N/A';

    const embed = new EmbedBuilder()
      .setTitle('🧠 DiscordOS Kernel Status')
      .setDescription(
        secureMode
          ? '🛡️ **SECURE MODE: ON** — restricted operations are blocked.'
          : 'Live kernel screen (state-driven)'
      )
      .addFields(
        { name: 'Bot', value: client.user?.tag ?? 'Unknown', inline: true },
        { name: 'Guild', value: guild.name, inline: true },
        { name: 'Guilds', value: String(client.guilds.cache.size), inline: true },
        { name: 'Ping', value: ping, inline: true },
        { name: 'Uptime', value: `${uptimeSec}s`, inline: true },
        { name: 'Last Update', value: `<t:${Math.floor(Date.now() / 1000)}:T>`, inline: true }
      )
      .setFooter({ text: `State-driven system • live kernel screen • ${SCREEN_MARKER}` })
      .setTimestamp();

    const controls = [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(IDS.KERNEL_REFRESH)
          .setLabel('Refresh')
          .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
          .setCustomId(IDS.KERNEL_SECURE_TOGGLE)
          .setLabel(secureMode ? 'Disable Secure Mode' : 'Enable Secure Mode')
          .setStyle(secureMode ? ButtonStyle.Success : ButtonStyle.Danger)
      )
    ];

    const channel = await this.ensureTextChannel(ctx, guild, this.channelName);
    if (!channel) return;

    // Find existing screen message (marker-based)
    let screenMessage = null;
    try {
      const recent = await channel.messages.fetch({ limit: 20 });
      screenMessage =
        recent.find((m) => (m.embeds?.[0]?.footer?.text ?? '').includes(SCREEN_MARKER)) ||
        recent.first() ||
        null;
    } catch (err) {
      logger?.warn({ err }, 'KernelStatusScreen: failed to fetch messages');
    }

    try {
      if (screenMessage) {
        await screenMessage.edit({ embeds: [embed], components: controls });
      } else {
        await channel.send({ embeds: [embed], components: controls });
      }
    } catch (err) {
      logger?.error({ err }, 'KernelStatusScreen: failed to send/edit screen message');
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
      logger?.warn(
        { guildId: guild.id, channelName },
        'KernelStatusScreen: missing permissions to create channel'
      );
      return null;
    }

    try {
      return await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        reason: 'DiscordOS: ensure kernel screen channel'
      });
    } catch (err) {
      logger?.error({ err, guildId: guild.id, channelName }, 'KernelStatusScreen: channel create failed');
      return null;
    }
  }
}
