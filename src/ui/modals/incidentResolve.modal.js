import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { IDS } from '../components/ids.js';

export function buildIncidentResolveModal() {
  const summary = new TextInputBuilder()
    .setCustomId('summary')
    .setLabel('Resolution summary')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('Root cause + fix + prevention notes')
    .setMaxLength(800)
    .setRequired(true);

  return new ModalBuilder()
    .setCustomId(IDS.INC_MODAL_RESOLVE)
    .setTitle('Resolve Incident')
    .addComponents(new ActionRowBuilder().addComponents(summary));
}
