import { routeInteraction } from '../../core/router.js';

export default async function interactionCreate(ctx, interaction) {
  try {
    await routeInteraction(ctx, interaction);
  } catch (err) {
    ctx.logger?.error({ err }, 'interactionCreate: handler error');

    // Best-effort user feedback
    try {
      const msg = 'An error occurred while processing your request.';
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: msg, ephemeral: true });
      } else {
        await interaction.reply({ content: msg, ephemeral: true });
      }
    } catch {
      // ignore
    }
  }
}
