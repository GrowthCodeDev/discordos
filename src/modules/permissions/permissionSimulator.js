import { PermissionsBitField, PermissionFlagsBits } from 'discord.js';

export const ACTIONS = [
  { id: 'VIEW_CHANNEL', label: 'View Channel', bit: PermissionFlagsBits.ViewChannel },
  { id: 'SEND_MESSAGES', label: 'Send Messages', bit: PermissionFlagsBits.SendMessages },
  { id: 'MANAGE_MESSAGES', label: 'Manage Messages', bit: PermissionFlagsBits.ManageMessages },
  { id: 'MANAGE_CHANNELS', label: 'Manage Channels', bit: PermissionFlagsBits.ManageChannels },
  { id: 'MANAGE_ROLES', label: 'Manage Roles', bit: PermissionFlagsBits.ManageRoles },
  { id: 'MENTION_EVERYONE', label: 'Mention @everyone', bit: PermissionFlagsBits.MentionEveryone }
];

export function actionById(id) {
  return ACTIONS.find((a) => a.id === id) ?? null;
}

/**
 * Explain+ permission simulation.
 * We compute a human-readable explanation close to Discord's resolution order:
 * - Base permissions: @everyone + all member roles (OR union)
 * - Channel overwrites applied in order:
 *   1) @everyone overwrite
 *   2) role overwrites (deny union, allow union)
 *   3) member overwrite
 */
export function simulatePermissions({ guild, channel, targetType, targetId, actionId }) {
  const action = actionById(actionId);
  if (!action) return { ok: false, error: 'Unknown action.' };

  if (!guild || !channel) return { ok: false, error: 'Missing guild or channel.' };

  if (targetType === 'user') {
    const member = guild.members.cache.get(targetId);
    if (!member) {
      return {
        ok: false,
        error: 'User not found in guild cache. (Ask the user to interact or enable Member caching.)'
      };
    }
    return explainForMember({ guild, channel, member, action });
  }

  if (targetType === 'role') {
    const role = guild.roles.cache.get(targetId);
    if (!role) return { ok: false, error: 'Role not found.' };
    return explainForRole({ guild, channel, role, action });
  }

  return { ok: false, error: 'Invalid target type.' };
}

/* ------------------------------ EXPLAINERS ------------------------------ */

function explainForMember({ guild, channel, member, action }) {
  const bit = action.bit;
  const explain = [];

  // Admin shortcut
  if (member.permissions.has(PermissionFlagsBits.Administrator)) {
    return {
      ok: true,
      allowed: true,
      explain: [
        'Administrator is present on the member → global allow (bypasses channel overwrites).'
      ],
      debug: { rule: 'ADMIN' }
    };
  }

  const everyoneRole = guild.roles.everyone;

  // Base permissions = OR union of @everyone + all member roles
  const roles = member.roles.cache;
  const baseBits = new PermissionsBitField(everyoneRole.permissions);

  for (const role of roles.values()) {
    baseBits.add(role.permissions);
  }

  const baseHas = baseBits.has(bit);

  const rolesGranting = [];
  // Which roles contribute that bit?
  if (everyoneRole.permissions.has(bit)) rolesGranting.push('@everyone');

  for (const role of roles.values()) {
    if (role.id === everyoneRole.id) continue;
    if (role.permissions.has(bit)) rolesGranting.push(role.name);
  }

  explain.push(`Base (roles union) → ${baseHas ? 'ALLOW' : 'DENY'}`);
  explain.push(
    rolesGranting.length
      ? `Roles granting this permission: ${rolesGranting.slice(0, 8).join(', ')}${rolesGranting.length > 8 ? '…' : ''}`
      : 'No roles grant this permission at base level.'
  );

  // Apply channel overwrites in Discord order
  const over = channel.permissionOverwrites?.cache;
  if (!over) {
    // Fallback: just use permissionsFor
    const finalAllowed = channel.permissionsFor(member)?.has(bit) ?? false;
    explain.push('No overwrites cache available → using channel.permissionsFor(member) as fallback.');
    explain.push(`Final → ${finalAllowed ? 'ALLOW' : 'DENY'}`);
    return { ok: true, allowed: finalAllowed, explain, debug: { rule: 'FALLBACK_PERMISSIONS_FOR' } };
  }

  // 1) @everyone overwrite
  const everyoneOw = over.get(everyoneRole.id) ?? null;
  let current = baseHas;

  if (everyoneOw) {
    const d = everyoneOw.deny?.has(bit) ?? false;
    const a = everyoneOw.allow?.has(bit) ?? false;

    if (d) {
      current = false;
      explain.push(`Overwrite @everyone: DENY → forces DENY`);
    }
    if (a) {
      current = true;
      explain.push(`Overwrite @everyone: ALLOW → forces ALLOW`);
    }
    if (!d && !a) explain.push(`Overwrite @everyone: no change`);
  } else {
    explain.push('Overwrite @everyone: none');
  }

  // 2) Role overwrites (deny union, allow union)
  let roleDeny = false;
  let roleAllow = false;
  const roleDenyNames = [];
  const roleAllowNames = [];

  for (const role of roles.values()) {
    const ow = over.get(role.id);
    if (!ow) continue;

    const d = ow.deny?.has(bit) ?? false;
    const a = ow.allow?.has(bit) ?? false;

    if (d) {
      roleDeny = true;
      roleDenyNames.push(role.name);
    }
    if (a) {
      roleAllow = true;
      roleAllowNames.push(role.name);
    }
  }

  if (roleDeny) {
    current = false;
    explain.push(
      `Role overwrites DENY (union): ${roleDenyNames.slice(0, 8).join(', ')}${roleDenyNames.length > 8 ? '…' : ''} → forces DENY`
    );
  } else {
    explain.push('Role overwrites DENY (union): none');
  }

  if (roleAllow) {
    current = true;
    explain.push(
      `Role overwrites ALLOW (union): ${roleAllowNames.slice(0, 8).join(', ')}${roleAllowNames.length > 8 ? '…' : ''} → forces ALLOW`
    );
  } else {
    explain.push('Role overwrites ALLOW (union): none');
  }

  // 3) Member overwrite
  const memberOw = over.get(member.id) ?? null;
  if (memberOw) {
    const d = memberOw.deny?.has(bit) ?? false;
    const a = memberOw.allow?.has(bit) ?? false;

    if (d) {
      current = false;
      explain.push(`Overwrite MEMBER: DENY → forces DENY`);
    }
    if (a) {
      current = true;
      explain.push(`Overwrite MEMBER: ALLOW → forces ALLOW`);
    }
    if (!d && !a) explain.push(`Overwrite MEMBER: no change`);
  } else {
    explain.push('Overwrite MEMBER: none');
  }

  // Final sanity check vs Discord helper (should match)
  const finalAllowed = channel.permissionsFor(member)?.has(bit) ?? current;
  if (finalAllowed !== current) {
    explain.push('Note: permissionsFor(member) differs from computed result (rare cache mismatch). Using permissionsFor.');
  }

  const final = finalAllowed;
  explain.push(`Final → ${final ? 'ALLOW' : 'DENY'}`);

  return { ok: true, allowed: final, explain, debug: { rule: 'EXPLAIN_PLUS_MEMBER' } };
}

function explainForRole({ guild, channel, role, action }) {
  const bit = action.bit;
  const explain = [];

  // Admin shortcut
  if (role.permissions.has(PermissionFlagsBits.Administrator)) {
    return {
      ok: true,
      allowed: true,
      explain: ['Role has Administrator → global allow (bypasses channel overwrites).'],
      debug: { rule: 'ADMIN_ROLE' }
    };
  }

  const baseHas = role.permissions.has(bit);
  explain.push(`Base (role permissions) → ${baseHas ? 'ALLOW' : 'DENY'}`);

  const over = channel.permissionOverwrites?.cache;
  if (!over) {
    const finalAllowed = channel.permissionsFor(role)?.has(bit) ?? false;
    explain.push('No overwrites cache available → using channel.permissionsFor(role) as fallback.');
    explain.push(`Final → ${finalAllowed ? 'ALLOW' : 'DENY'}`);
    return { ok: true, allowed: finalAllowed, explain, debug: { rule: 'FALLBACK_PERMISSIONS_FOR_ROLE' } };
  }

  let current = baseHas;

  // @everyone overwrite (still applies before role overwrite)
  const everyoneRole = guild.roles.everyone;
  const everyoneOw = over.get(everyoneRole.id) ?? null;
  if (everyoneOw) {
    const d = everyoneOw.deny?.has(bit) ?? false;
    const a = everyoneOw.allow?.has(bit) ?? false;
    if (d) {
      current = false;
      explain.push(`Overwrite @everyone: DENY → forces DENY`);
    }
    if (a) {
      current = true;
      explain.push(`Overwrite @everyone: ALLOW → forces ALLOW`);
    }
    if (!d && !a) explain.push('Overwrite @everyone: no change');
  } else {
    explain.push('Overwrite @everyone: none');
  }

  // Role overwrite
  const roleOw = over.get(role.id) ?? null;
  if (roleOw) {
    const d = roleOw.deny?.has(bit) ?? false;
    const a = roleOw.allow?.has(bit) ?? false;

    if (d) {
      current = false;
      explain.push(`Overwrite ROLE: DENY → forces DENY`);
    }
    if (a) {
      current = true;
      explain.push(`Overwrite ROLE: ALLOW → forces ALLOW`);
    }
    if (!d && !a) explain.push('Overwrite ROLE: no change');
  } else {
    explain.push('Overwrite ROLE: none');
  }

  const finalAllowed = channel.permissionsFor(role)?.has(bit) ?? current;
  if (finalAllowed !== current) {
    explain.push('Note: permissionsFor(role) differs from computed result (rare cache mismatch). Using permissionsFor.');
  }

  const final = finalAllowed;
  explain.push(`Final → ${final ? 'ALLOW' : 'DENY'}`);

  return { ok: true, allowed: final, explain, debug: { rule: 'EXPLAIN_PLUS_ROLE' } };
}
