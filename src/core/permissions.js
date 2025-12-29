import { PermissionFlagsBits } from 'discord.js';

export function isOsAdmin(ctx, member) {
  if (!member) return false;

  // A) Admin permission (server-wide)
  if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;

  // B) Role-based admin gate (recommended)
  const roleId = process.env.OS_ADMIN_ROLE_ID;
  if (roleId && member.roles?.cache?.has(roleId)) return true;

  return false;
}

export async function requireOsAdmin(ctx, interaction) {
  const member = interaction.member; // GuildMember (for guild interactions)
  if (isOsAdmin(ctx, member)) return true;

  await replyEphemeralSafe(interaction, '⛔ You are not allowed to perform this action.');
  return false;
}

async function replyEphemeralSafe(interaction, content) {
  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content, ephemeral: true });
    } else {
      await interaction.reply({ content, ephemeral: true });
    }
  } catch {
    // ignore
  }
}
