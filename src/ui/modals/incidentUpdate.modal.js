import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { IDS } from '../components/ids.js';

export function buildIncidentUpdateModal() {
  const update = new TextInputBuilder()
    .setCustomId('update')
    .setLabel('Status update')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('What changed? What is the current status?')
    .setMaxLength(900)
    .setRequired(true);

  const nextEta = new TextInputBuilder()
    .setCustomId('nextEta')
    .setLabel('Next update ETA (optional)')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('e.g. 15m / 1h / 18:30 / ASAP')
    .setMaxLength(40)
    .setRequired(false);

  return new ModalBuilder()
    .setCustomId(IDS.INC_MODAL_UPDATE)
    .setTitle('Post Incident Update')
    .addComponents(
      new ActionRowBuilder().addComponents(update),
      new ActionRowBuilder().addComponents(nextEta)
    );
}
