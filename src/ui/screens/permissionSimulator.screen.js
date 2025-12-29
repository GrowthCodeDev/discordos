import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  EmbedBuilder,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  UserSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';

import { BaseScreen } from './baseScreen.js';
import { IDS } from '../components/ids.js';
import { ACTIONS } from '../../modules/permissions/permissionSimulator.js';

const SCREEN_MARKER = 'discordos:screen:permission-simulator';

export class PermissionSimulatorScreen extends BaseScreen {
  constructor() {
    super({ id: 'permission-simulator', channelName: 'permissions' });
  }

  async render(ctx, guild) {
    const channel = await this.ensureTextChannel(ctx, guild, this.channelName);
    if (!channel) return;

    // This screen is "global", but selections are per-user session.
    const embed = new EmbedBuilder()
      .setTitle('🧪 Permission Simulator')
      .setDescription(
        [
          'Select a target, a channel, and an action, then click **Run**.',
          'Results are returned **ephemerally** (no spam).'
        ].join('\n')
      )
      .addFields(
        { name: 'Tip', value: 'This is computed using Discord channel permissions resolution.', inline: false }
      )
      .setFooter({ text: `State-driven system • live permissions screen • ${SCREEN_MARKER}` })
      .setTimestamp();

    const rows = [];

    // Target selectors (user / role)
    rows.push(
      new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
          .setCustomId(IDS.PERM_TARGET_USER)
          .setPlaceholder('Pick a user (target)')
          .setMinValues(0)
          .setMaxValues(1)
      )
    );

    rows.push(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId(IDS.PERM_TARGET_ROLE)
          .setPlaceholder('Pick a role (target)')
          .setMinValues(0)
          .setMaxValues(1)
      )
    );

    // Channel selector
    rows.push(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(IDS.PERM_CHANNEL)
          .setPlaceholder('Pick a channel')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum)
          .setMinValues(0)
          .setMaxValues(1)
      )
    );

    // Action selector
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(IDS.PERM_ACTION)
          .setPlaceholder('Pick an action to test')
          .addOptions(ACTIONS.map(a => ({ label: a.label, value: a.id })))
          .setMinValues(0)
          .setMaxValues(1)
      )
    );

    // Run / refresh
    rows.push(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(IDS.PERM_RUN).setLabel('Run').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(IDS.PERM_REFRESH).setLabel('Refresh').setStyle(ButtonStyle.Secondary)
      )
    );

    // Find screen message
    const recent = await channel.messages.fetch({ limit: 20 });
    const existing =
      recent.find(m => (m.embeds?.[0]?.footer?.text ?? '').includes(SCREEN_MARKER)) ||
      recent.first() ||
      null;

    if (existing) await existing.edit({ embeds: [embed], components: rows });
    else await channel.send({ embeds: [embed], components: rows });
  }
}
