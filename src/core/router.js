import { scheduleScreenRender } from '../ui/renderer/screenUpdater.js';
import { IDS } from '../ui/components/ids.js';

import { requireOsAdmin } from './permissions.js';
import { audit } from './audit.js';

import { simulatePermissions, actionById } from '../modules/permissions/permissionSimulator.js';

import { buildIncidentStartModal } from '../ui/modals/incidentStart.modal.js';
import { buildIncidentResolveModal } from '../ui/modals/incidentResolve.modal.js';
import { buildIncidentUpdateModal } from '../ui/modals/incidentUpdate.modal.js';

export async function routeInteraction(ctx, interaction) {
  if (
    !interaction.isButton() &&
    !interaction.isAnySelectMenu() &&
    !interaction.isModalSubmit() &&
    !interaction.isChatInputCommand() &&
    !interaction.isUserContextMenuCommand() &&
    !interaction.isMessageContextMenuCommand()
  ) return;

  if (interaction.isButton()) return routeButton(ctx, interaction);
  if (interaction.isAnySelectMenu()) return routeSelect(ctx, interaction);
  if (interaction.isModalSubmit()) return routeModal(ctx, interaction);

  if (interaction.isChatInputCommand()) return replyEphemeralSafe(interaction, 'Slash routing not implemented yet.');
  if (interaction.isUserContextMenuCommand() || interaction.isMessageContextMenuCommand()) {
    return replyEphemeralSafe(interaction, 'Context routing not implemented yet.');
  }
}

/* ----------------------------- BUTTON ROUTING ----------------------------- */

async function routeButton(ctx, interaction) {
  const { customId } = interaction;
  const guildId = interaction.guildId;

  if (guildId && ctx.securityState?.isSecure(guildId)) {
    const allowed = isAllowedInSecureMode(customId);
    if (!allowed) {
      ctx.eventBus?.push(guildId, {
        level: 'warn',
        source: 'security',
        message: `🛡️ Secure Mode blocked action: ${customId} (by <@${interaction.user.id}>)`
      });
      await replyEphemeralSafe(interaction, '🛡️ Secure Mode is ON. This operation is blocked.');
      return;
    }
  }

  // Kernel
  if (customId === IDS.KERNEL_REFRESH) return kernelRefresh(ctx, interaction);
  if (customId === IDS.KERNEL_SECURE_TOGGLE) return kernelSecureToggle(ctx, interaction);

  // Process Manager
  if (customId === IDS.PROC_REFRESH) return procRefresh(ctx, interaction);
  if (customId === IDS.PROC_START_DEMO) return procStartDemo(ctx, interaction);

  // Event Bus
  if (customId === IDS.EVB_REFRESH) return evbRefresh(ctx, interaction);
  if (customId === IDS.EVB_CLEAR) return evbClear(ctx, interaction);

  // Permission Simulator
  if (customId === IDS.PERM_REFRESH) return permRefresh(ctx, interaction);
  if (customId === IDS.PERM_RUN) return permRun(ctx, interaction);

  // Incident Mode
  if (customId === IDS.INC_REFRESH) return incRefresh(ctx, interaction);
  if (customId === IDS.INC_START) return incStartOpenModal(ctx, interaction);
  if (customId === IDS.INC_UPDATE) return incUpdateOpenModal(ctx, interaction);
  if (customId === IDS.INC_RESOLVE) return incResolveOpenModal(ctx, interaction);

  // Payload actions: os:proc:open/cancel/retry:<procId>
  const parsed = parseOsCustomId(customId);
  if (!parsed) return replyEphemeralSafe(interaction, 'Unknown action.');

  const { domain, action, payload } = parsed;

  if (domain === 'proc') {
    if (action === 'open') return procOpen(ctx, interaction, payload);
    if (action === 'cancel') return procCancel(ctx, interaction, payload);
    if (action === 'retry') return procRetry(ctx, interaction, payload);
  }

  return replyEphemeralSafe(interaction, 'Unknown OS action.');
}

/* ----------------------------- SELECT ROUTING ----------------------------- */

async function routeSelect(ctx, interaction) {
  const guildId = interaction.guildId;
  if (!guildId) return;

  const userId = interaction.user.id;

  if (interaction.customId === IDS.PERM_TARGET_USER) {
    const id = interaction.values?.[0] ?? null;
    ctx.permissionSessions.set(guildId, userId, { targetType: id ? 'user' : null, targetId: id });
    return interaction.reply({ content: id ? `Target user set: <@${id}>` : 'Target cleared.', ephemeral: true });
  }

  if (interaction.customId === IDS.PERM_TARGET_ROLE) {
    const id = interaction.values?.[0] ?? null;
    ctx.permissionSessions.set(guildId, userId, { targetType: id ? 'role' : null, targetId: id });
    return interaction.reply({ content: id ? `Target role set: <@&${id}>` : 'Target cleared.', ephemeral: true });
  }

  if (interaction.customId === IDS.PERM_CHANNEL) {
    const id = interaction.values?.[0] ?? null;
    ctx.permissionSessions.set(guildId, userId, { channelId: id });
    return interaction.reply({ content: id ? `Channel set: <#${id}>` : 'Channel cleared.', ephemeral: true });
  }

  if (interaction.customId === IDS.PERM_ACTION) {
    const id = interaction.values?.[0] ?? null;
    ctx.permissionSessions.set(guildId, userId, { action: id });
    const a = id ? actionById(id) : null;
    return interaction.reply({ content: a ? `Action set: **${a.label}**` : 'Action cleared.', ephemeral: true });
  }

  return interaction.reply({ content: 'Unknown selection.', ephemeral: true });
}

/* ------------------------------ MODAL ROUTING ----------------------------- */

async function routeModal(ctx, interaction) {
  const guildId = interaction.guildId;
  if (!guildId) return;

  if (ctx.securityState?.isSecure(guildId)) {
    await replyEphemeralSafe(interaction, '🛡️ Secure Mode is ON. This operation is blocked.');
    return;
  }

  // START
  if (interaction.customId === IDS.INC_MODAL_START) {
    if (!(await requireOsAdmin(ctx, interaction))) return;

    audit(ctx, interaction, { level: 'warn', message: 'Incident modal submit (start)' });
    await interaction.deferReply({ ephemeral: true });

    const title = interaction.fields.getTextInputValue('title');
    const impact = interaction.fields.getTextInputValue('impact');
    const oncall = interaction.fields.getTextInputValue('oncall') ?? '';

    const guild = interaction.guild;
    if (!guild) return interaction.editReply('Guild not found.');

    const parent = guild.channels.cache.find((c) => c.name === 'incidents' && c.isTextBased());
    if (!parent) return interaction.editReply('Incidents channel not found yet. Restart the bot once.');

    const incident = await ctx.incidentManager.start({
      guildId,
      parentChannelId: parent.id,
      openedById: interaction.user.id,
      title,
      impact,
      oncallMention: oncall
    });

    ctx.eventBus?.push(guildId, { level: 'warn', source: 'incident', message: `🚨 Incident opened: ${incident.id} by <@${interaction.user.id}>` });

    scheduleScreenRender(ctx, { guildId, screenId: 'incident' });
    scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

    return interaction.editReply(`🚨 Incident started: **${incident.id}**\nThread: https://discord.com/channels/${guildId}/${incident.threadId}`);
  }

  // UPDATE
  if (interaction.customId === IDS.INC_MODAL_UPDATE) {
    if (!(await requireOsAdmin(ctx, interaction))) return;

    audit(ctx, interaction, { level: 'warn', message: 'Incident modal submit (update)' });
    await interaction.deferReply({ ephemeral: true });

    if (!ctx.incidentManager.isOpen(guildId)) return interaction.editReply('No open incident.');

    const updateText = interaction.fields.getTextInputValue('update');
    const nextEta = interaction.fields.getTextInputValue('nextEta') ?? '';

    const incident = await ctx.incidentManager.postUpdate({
      guildId,
      postedById: interaction.user.id,
      updateText,
      nextEta
    });

    if (!incident) return interaction.editReply('Failed to post update.');

    ctx.eventBus?.push(guildId, { level: 'info', source: 'incident', message: `🟡 Incident update posted by <@${interaction.user.id}> (${incident.id})` });

    scheduleScreenRender(ctx, { guildId, screenId: 'incident' });
    scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

    return interaction.editReply('🟡 Update posted.');
  }

  // RESOLVE
  if (interaction.customId === IDS.INC_MODAL_RESOLVE) {
    if (!(await requireOsAdmin(ctx, interaction))) return;

    audit(ctx, interaction, { level: 'warn', message: 'Incident modal submit (resolve)' });
    await interaction.deferReply({ ephemeral: true });

    const summary = interaction.fields.getTextInputValue('summary');

    const incident = await ctx.incidentManager.resolve({
      guildId,
      resolvedById: interaction.user.id,
      summary
    });

    if (!incident) return interaction.editReply('No open incident to resolve.');

    ctx.eventBus?.push(guildId, { level: 'info', source: 'incident', message: `✅ Incident resolved: ${incident.id} by <@${interaction.user.id}>` });

    scheduleScreenRender(ctx, { guildId, screenId: 'incident' });
    scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

    return interaction.editReply(`✅ Incident resolved: **${incident.id}**`);
  }

  return replyEphemeralSafe(interaction, 'Unknown modal.');
}

/* ----------------------------- KERNEL ACTIONS ----------------------------- */

async function kernelRefresh(ctx, interaction) {
  audit(ctx, interaction, { message: 'Kernel refresh' });
  await interaction.deferUpdate();
  if (!interaction.guildId) return;
  scheduleScreenRender(ctx, { guildId: interaction.guildId, screenId: 'kernel-status' });
}

async function kernelSecureToggle(ctx, interaction) {
  if (!(await requireOsAdmin(ctx, interaction))) return;

  audit(ctx, interaction, { level: 'warn', message: 'Secure mode toggle' });
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guildId;
  if (!guildId) return interaction.editReply('Guild not found.');

  const enabled = ctx.securityState.toggle(guildId);

  ctx.eventBus?.push(guildId, {
    level: enabled ? 'warn' : 'info',
    source: 'security',
    message: enabled ? `🛡️ Secure Mode ENABLED by <@${interaction.user.id}>` : `✅ Secure Mode DISABLED by <@${interaction.user.id}>`
  });

  scheduleScreenRender(ctx, { guildId, screenId: 'kernel-status' });
  scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

  return interaction.editReply(enabled ? '🛡️ Secure Mode enabled.' : '✅ Secure Mode disabled.');
}

/* -------------------------- PROCESS MANAGER ACTIONS ------------------------ */

async function procRefresh(ctx, interaction) {
  audit(ctx, interaction, { message: 'Process manager refresh' });
  await interaction.deferUpdate();
  if (!interaction.guildId) return;
  scheduleScreenRender(ctx, { guildId: interaction.guildId, screenId: 'process-manager' });
}

async function procStartDemo(ctx, interaction) {
  audit(ctx, interaction, { message: 'Start demo process' });
  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  const guildId = interaction.guildId;
  if (!guild || !guildId) return interaction.editReply('Guild not found.');

  const parent = guild.channels.cache.find((c) => c.name === 'process-manager' && c.isTextBased());
  if (!parent) return interaction.editReply('Process Manager channel not found yet. Restart the bot once.');

  const proc = await ctx.processManager.startDemoProcess({ guildId, ownerId: interaction.user.id, parentChannelId: parent.id });

  ctx.eventBus?.push(guildId, { level: 'info', source: 'process', message: `🧩 Process started: ${proc.title} (${proc.id})` });

  scheduleScreenRender(ctx, { guildId, screenId: 'process-manager' });
  scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

  const link = proc.threadId ? `https://discord.com/channels/${guildId}/${proc.threadId}` : 'N/A';
  return interaction.editReply(`✅ Demo process started: \`${proc.id}\`\nThread: ${link}`);
}

async function procOpen(ctx, interaction, procId) {
  audit(ctx, interaction, { message: `Open process thread (${procId})` });

  const guildId = interaction.guildId;
  if (!guildId || !procId) return replyEphemeralSafe(interaction, 'Invalid request.');

  const proc = ctx.processManager.get(guildId, procId);
  if (!proc?.threadId) return replyEphemeralSafe(interaction, 'Thread not available.');

  return replyEphemeralSafe(interaction, `🔗 Open thread: https://discord.com/channels/${guildId}/${proc.threadId}`);
}

async function procCancel(ctx, interaction, procId) {
  if (!(await requireOsAdmin(ctx, interaction))) return;

  audit(ctx, interaction, { level: 'warn', message: `Cancel process (${procId})` });
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guildId;
  if (!guildId || !procId) return interaction.editReply('Invalid request.');

  await ctx.processManager.cancel({ guildId, procId });

  ctx.eventBus?.push(guildId, { level: 'warn', source: 'process', message: `🛑 Process canceled (${procId})` });

  scheduleScreenRender(ctx, { guildId, screenId: 'process-manager' });
  scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

  return interaction.editReply('🛑 Process canceled.');
}

async function procRetry(ctx, interaction, procId) {
  if (!(await requireOsAdmin(ctx, interaction))) return;

  audit(ctx, interaction, { level: 'warn', message: `Retry process (${procId})` });
  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  const guildId = interaction.guildId;
  if (!guild || !guildId || !procId) return interaction.editReply('Invalid request.');

  const parent = guild.channels.cache.find((c) => c.name === 'process-manager' && c.isTextBased());
  if (!parent) return interaction.editReply('Process Manager channel not found.');

  const newProc = await ctx.processManager.retryDemo({ guildId, ownerId: interaction.user.id, parentChannelId: parent.id, procId });
  if (!newProc) return interaction.editReply('Retry not supported for this process.');

  ctx.eventBus?.push(guildId, { level: 'info', source: 'process', message: `🔁 Process retried → new process ${newProc.id}` });

  scheduleScreenRender(ctx, { guildId, screenId: 'process-manager' });
  scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

  const link = newProc.threadId ? `https://discord.com/channels/${guildId}/${newProc.threadId}` : 'N/A';
  return interaction.editReply(`🔁 Retried. New process: \`${newProc.id}\`\nThread: ${link}`);
}

/* ------------------------------ EVENT BUS -------------------------------- */

async function evbRefresh(ctx, interaction) {
  audit(ctx, interaction, { message: 'Event bus refresh' });
  await interaction.deferUpdate();
  if (!interaction.guildId) return;
  scheduleScreenRender(ctx, { guildId: interaction.guildId, screenId: 'event-bus' });
}

async function evbClear(ctx, interaction) {
  if (!(await requireOsAdmin(ctx, interaction))) return;

  audit(ctx, interaction, { level: 'warn', message: 'Event bus cleared' });
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guildId;
  if (!guildId) return interaction.editReply('Guild not found.');

  ctx.eventBus?.eventsByGuild?.set(guildId, []);
  scheduleScreenRender(ctx, { guildId, screenId: 'event-bus' });

  return interaction.editReply('✅ Event bus cleared.');
}

/* ------------------------- PERMISSION SIMULATOR --------------------------- */

async function permRefresh(ctx, interaction) {
  audit(ctx, interaction, { message: 'Permission simulator refresh' });
  await interaction.deferUpdate();
  if (!interaction.guildId) return;
  scheduleScreenRender(ctx, { guildId: interaction.guildId, screenId: 'permission-simulator' });
}

async function permRun(ctx, interaction) {
  const guild = interaction.guild;
  const guildId = interaction.guildId;
  if (!guild || !guildId) return;

  const session = ctx.permissionSessions.get(guildId, interaction.user.id);

  if (!session.targetType || !session.targetId || !session.channelId || !session.action) {
    return replyEphemeralSafe(interaction, 'Missing selection. Pick a target, channel, and action first.');
  }

  const channel = guild.channels.cache.get(session.channelId);
  if (!channel) return replyEphemeralSafe(interaction, 'Channel not found in cache.');

  audit(ctx, interaction, {
    message: `Permission sim run (${session.targetType}:${session.targetId} on ${session.channelId} action ${session.action})`
  });

  const result = simulatePermissions({
    guild,
    channel,
    targetType: session.targetType,
    targetId: session.targetId,
    actionId: session.action
  });

  if (!result.ok) return replyEphemeralSafe(interaction, `❌ ${result.error}`);

  const verdict = result.allowed ? '✅ ALLOW' : '⛔ DENY';
  const a = actionById(session.action);

  // Explain+ output (trim to avoid huge messages)
  const lines = (result.explain ?? []).map((x) => `- ${x}`);
  const explainText = lines.slice(0, 14).join('\n') + (lines.length > 14 ? '\n- …' : '');

  return replyEphemeralSafe(
    interaction,
    [
      `**${verdict}**`,
      `Target: ${session.targetType === 'user' ? `<@${session.targetId}>` : `<@&${session.targetId}>`}`,
      `Channel: <#${session.channelId}>`,
      `Action: ${a ? `**${a.label}**` : `\`${session.action}\``}`,
      '',
      '**Explain+ (resolution path)**',
      explainText || '- (no details)'
    ].join('\n')
  );
}

/* ------------------------------ INCIDENT MODE ----------------------------- */

async function incRefresh(ctx, interaction) {
  audit(ctx, interaction, { message: 'Incident screen refresh' });
  await interaction.deferUpdate();
  if (!interaction.guildId) return;
  scheduleScreenRender(ctx, { guildId: interaction.guildId, screenId: 'incident' });
}

async function incStartOpenModal(ctx, interaction) {
  if (!(await requireOsAdmin(ctx, interaction))) return;
  audit(ctx, interaction, { level: 'warn', message: 'Open incident start modal' });

  const guildId = interaction.guildId;
  if (guildId && ctx.incidentManager.isOpen(guildId)) {
    return replyEphemeralSafe(interaction, 'An incident is already OPEN.');
  }

  return interaction.showModal(buildIncidentStartModal());
}

async function incUpdateOpenModal(ctx, interaction) {
  if (!(await requireOsAdmin(ctx, interaction))) return;
  audit(ctx, interaction, { level: 'warn', message: 'Open incident update modal' });

  const guildId = interaction.guildId;
  if (!guildId || !ctx.incidentManager.isOpen(guildId)) {
    return replyEphemeralSafe(interaction, 'No open incident.');
  }

  return interaction.showModal(buildIncidentUpdateModal());
}

async function incResolveOpenModal(ctx, interaction) {
  if (!(await requireOsAdmin(ctx, interaction))) return;
  audit(ctx, interaction, { level: 'warn', message: 'Open incident resolve modal' });

  const guildId = interaction.guildId;
  if (!guildId || !ctx.incidentManager.isOpen(guildId)) {
    return replyEphemeralSafe(interaction, 'No open incident to resolve.');
  }

  return interaction.showModal(buildIncidentResolveModal());
}

/* ------------------------------ SECURE MODE ------------------------------- */

function isAllowedInSecureMode(customId) {
  if (customId === IDS.KERNEL_SECURE_TOGGLE) return true;

  const allowed = new Set([
    IDS.KERNEL_REFRESH,
    IDS.PROC_REFRESH,
    IDS.EVB_REFRESH,
    IDS.PERM_REFRESH,
    IDS.INC_REFRESH
  ]);
  if (allowed.has(customId)) return true;

  if (customId.startsWith('os:proc:open:')) return true;

  if (customId === IDS.PERM_RUN) return true;

  return false;
}

/* ------------------------------ UTILITIES -------------------------------- */

function parseOsCustomId(customId) {
  if (!customId || !customId.startsWith('os:')) return null;

  const parts = customId.split(':');
  if (parts.length < 3) return null;

  const domain = parts[1];
  const action = parts[2];
  const payload = parts.slice(3).join(':') || null;

  return { domain, action, payload };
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
