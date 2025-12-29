import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export function row(...components) {
  return new ActionRowBuilder().addComponents(...components);
}

export function btn(customId, label, style = ButtonStyle.Secondary, opts = {}) {
  const b = new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style);

  if (opts.disabled) b.setDisabled(true);
  if (opts.emoji) b.setEmoji(opts.emoji);

  return b;
}
