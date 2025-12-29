import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { IDS } from '../components/ids.js';

export function buildIncidentStartModal() {
  const title = new TextInputBuilder()
    .setCustomId('title')
    .setLabel('Incident title')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('e.g. Outage: bot not responding')
    .setMaxLength(80)
    .setRequired(true);

  const impact = new TextInputBuilder()
    .setCustomId('impact')
    .setLabel('Impact (who/what is affected?)')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('e.g. Commands failing for all users in #support')
    .setMaxLength(500)
    .setRequired(true);

  const oncall = new TextInputBuilder()
    .setCustomId('oncall')
    .setLabel('On-call mention (optional)')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('e.g. @OnCall or <@&ROLE_ID> (leave empty if none)')
    .setMaxLength(80)
    .setRequired(false);

  return new ModalBuilder()
    .setCustomId(IDS.INC_MODAL_START)
    .setTitle('Start Incident')
    .addComponents(
      new ActionRowBuilder().addComponents(title),
      new ActionRowBuilder().addComponents(impact),
      new ActionRowBuilder().addComponents(oncall)
    );
}
