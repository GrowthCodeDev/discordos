import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { BaseScreen } from './baseScreen.js';
import { IDS } from '../components/ids.js';

const SCREEN_MARKER = 'discordos:screen:incident';

export class IncidentScreen extends BaseScreen {
  constructor() {
    super({ id: 'incident', channelName: 'incidents' });
  }

  async render(ctx, guild) {
    const channel = await this.ensureTextChannel(ctx, guild, this.channelName);
    if (!channel) return;

    const incident = ctx.incidentManager.get(guild.id);

    let desc = 'No open incident.';
    if (incident?.status === 'OPEN') {
      const parts = [
        `**INCIDENT: OPEN**`,
        `Title: **${incident.title}**`,
        incident.oncallMention ? `On-call: ${incident.oncallMention}` : null,
        `Thread: https://discord.com/channels/${guild.id}/${incident.threadId}`
      ].filter(Boolean);

      // Update info
      if (incident.lastUpdateAt) {
        parts.push('');
        parts.push(`Last update: <t:${Math.floor(incident.lastUpdateAt / 1000)}:R> by <@${incident.lastUpdateById}>`);
        if (incident.nextUpdateEta && String(incident.nextUpdateEta).trim() !== '') {
          parts.push(`Next ETA: **${incident.nextUpdateEta}**`);
        }
        if (incident.lastUpdateText && incident.lastUpdateText.trim() !== '') {
          const preview = incident.lastUpdateText.length > 240
            ? `${incident.lastUpdateText.slice(0, 240)}…`
            : incident.lastUpdateText;
          parts.push('');
          parts.push(`**Latest update (preview)**`);
          parts.push(preview);
        }
      }

      desc = parts.join('\n');
    }

    const embed = new EmbedBuilder()
      .setTitle('🚨 Incident Mode')
      .setDescription(desc)
      .addFields({ name: 'Last Screen Refresh', value: `<t:${Math.floor(Date.now() / 1000)}:T>`, inline: true })
      .setFooter({ text: `State-driven system • live incident screen • ${SCREEN_MARKER}` })
      .setTimestamp();

    const isOpen = incident?.status === 'OPEN';

    const rows = [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(IDS.INC_START)
          .setLabel('Start Incident')
          .setStyle(ButtonStyle.Danger)
          .setDisabled(isOpen),

        new ButtonBuilder()
          .setCustomId(IDS.INC_UPDATE)
          .setLabel('Post Update')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(!isOpen),

        new ButtonBuilder()
          .setCustomId(IDS.INC_RESOLVE)
          .setLabel('Resolve')
          .setStyle(ButtonStyle.Success)
          .setDisabled(!isOpen),

        new ButtonBuilder()
          .setCustomId(IDS.INC_REFRESH)
          .setLabel('Refresh')
          .setStyle(ButtonStyle.Secondary)
      )
    ];

    const recent = await channel.messages.fetch({ limit: 20 });
    const existing =
      recent.find((m) => (m.embeds?.[0]?.footer?.text ?? '').includes(SCREEN_MARKER)) ||
      recent.first() ||
      null;

    if (existing) await existing.edit({ embeds: [embed], components: rows });
    else await channel.send({ embeds: [embed], components: rows });
  }
}
