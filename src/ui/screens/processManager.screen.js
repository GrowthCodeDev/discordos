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

const SCREEN_MARKER = 'discordos:screen:process-manager';

function fmtStatus(s) {
  if (s === 'RUNNING') return '🟡 RUNNING';
  if (s === 'DONE') return '🟢 DONE';
  if (s === 'FAILED') return '🔴 FAILED';
  if (s === 'CANCELED') return '⚪ CANCELED';
  return s;
}

function shortId(id) {
  return id.length > 10 ? `${id.slice(0, 6)}…${id.slice(-4)}` : id;
}

export class ProcessManagerScreen extends BaseScreen {
  constructor() {
    super({ id: 'process-manager', channelName: 'process-manager' });
  }

  async render(ctx, guild) {
    const { client, logger, processManager } = ctx;

    const channel = await this.ensureTextChannel(ctx, guild, this.channelName);
    if (!channel) return;

    const list = processManager.list(guild.id).slice(0, 5); // show 5 latest (keeps UI within limits)

    const embed = new EmbedBuilder()
      .setTitle('🧩 DiscordOS Process Manager')
      .setDescription('Threads = processes. This screen is live (edited), no spam.')
      .addFields(
        {
          name: 'Active / Recent',
          value:
            list.length === 0
              ? 'No processes yet.'
              : list
                  .map((p, i) => {
                    const owner = p.ownerId ? `<@${p.ownerId}>` : 'Unknown';
                    const threadLink = p.threadId
                      ? `https://discord.com/channels/${p.guildId}/${p.threadId}`
                      : 'N/A';
                    return `**${i + 1}. ${p.title}** • \`${shortId(p.id)}\`\n${fmtStatus(p.status)} • Owner: ${owner}\nThread: ${threadLink}`;
                  })
                  .join('\n\n')
        },
        {
          name: 'Last Update',
          value: `<t:${Math.floor(Date.now() / 1000)}:T>`,
          inline: true
        }
      )
      .setFooter({ text: `State-driven system • live process screen • ${SCREEN_MARKER}` })
      .setTimestamp();

    // Global controls
    const row1 = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(IDS.PROC_REFRESH).setLabel('Refresh').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(IDS.PROC_START_DEMO).setLabel('Start Demo Process').setStyle(ButtonStyle.Primary)
    );

    // Per-process actions (max 5 rows total; we already used 1 row)
    const rows = [row1];

    for (const p of list) {
      rows.push(
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`os:proc:open:${p.id}`)
            .setLabel('Open Thread')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!p.threadId),

          new ButtonBuilder()
            .setCustomId(`os:proc:cancel:${p.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Danger)
            .setDisabled(p.status !== 'RUNNING'),

          new ButtonBuilder()
            .setCustomId(`os:proc:retry:${p.id}`)
            .setLabel('Retry')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!(p.status === 'FAILED' || p.status === 'CANCELED'))
        )
      );

      // Discord max 5 rows total
      if (rows.length >= 5) break;
    }

    // Find the screen message
    let screenMessage = null;
    try {
      const recent = await channel.messages.fetch({ limit: 20 });
      screenMessage =
        recent.find((m) => {
          const e = m.embeds?.[0];
          const footer = e?.footer?.text ?? '';
          return footer.includes(SCREEN_MARKER);
        }) || recent.first() || null;
    } catch (err) {
      logger?.warn({ err }, 'ProcessManagerScreen: failed to fetch messages');
    }

    try {
      if (screenMessage) {
        await screenMessage.edit({ embeds: [embed], components: rows });
      } else {
        await channel.send({ embeds: [embed], components: rows });
      }
    } catch (err) {
      logger?.error({ err }, 'ProcessManagerScreen: failed to send/edit screen message');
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
      logger?.warn({ guildId: guild.id, channelName }, 'Missing perms to create channel');
      return null;
    }

    try {
      return await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        reason: 'DiscordOS: ensure process manager screen channel'
      });
    } catch (err) {
      logger?.error({ err, guildId: guild.id, channelName }, 'Channel create failed');
      return null;
    }
  }
}
