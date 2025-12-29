export class IncidentManager {
  constructor({ client, logger }) {
    this.client = client;
    this.logger = logger;

    // guildId -> incident
    this.current = new Map();
    this.seq = new Map(); // guildId -> number
  }

  get(guildId) {
    return this.current.get(guildId) ?? null;
  }

  isOpen(guildId) {
    const i = this.get(guildId);
    return i?.status === 'OPEN';
  }

  async start({ guildId, parentChannelId, openedById, title, impact, oncallMention }) {
    if (this.isOpen(guildId)) return this.get(guildId);

    const guild = this.client.guilds.cache.get(guildId);
    if (!guild) throw new Error('Guild not found');

    const parent = guild.channels.cache.get(parentChannelId);
    if (!parent || !parent.isTextBased()) throw new Error('Invalid parent channel');

    const n = (this.seq.get(guildId) ?? 0) + 1;
    this.seq.set(guildId, n);

    const name = `incident-${new Date().toISOString().slice(0, 10)}-${String(n).padStart(3, '0')}`;
    const thread = await parent.threads.create({
      name,
      reason: 'DiscordOS Incident Mode',
      autoArchiveDuration: 1440
    });

    const oncallLine = oncallMention && String(oncallMention).trim() !== '' ? `On-call: ${oncallMention}` : null;

    await thread.send({
      content: [
        `🚨 **INCIDENT OPEN** — ${title ?? 'Untitled incident'}`,
        `Opened by: <@${openedById}>`,
        oncallLine,
        '',
        `**Impact**`,
        impact ?? '(not provided)',
        '',
        '**Checklist**',
        '- What happened?',
        '- Current status?',
        '- Mitigation steps?',
        '- Who is assigned?',
        '- Next update time?'
      ]
        .filter(Boolean)
        .join('\n')
    });

    const incident = {
      id: name,
      status: 'OPEN',
      title: title ?? 'Untitled incident',
      impact: impact ?? '',
      oncallMention: oncallMention ?? '',
      openedById,
      startedAt: Date.now(),
      resolvedAt: null,
      threadId: thread.id,
      parentChannelId,

      // Update tracking
      lastUpdateAt: null,
      lastUpdateById: null,
      lastUpdateText: '',
      nextUpdateEta: ''
    };

    this.current.set(guildId, incident);
    return incident;
  }

  async postUpdate({ guildId, postedById, updateText, nextEta }) {
    const incident = this.get(guildId);
    if (!incident || incident.status !== 'OPEN') return null;

    const now = Date.now();
    incident.lastUpdateAt = now;
    incident.lastUpdateById = postedById;
    incident.lastUpdateText = updateText ?? '';
    incident.nextUpdateEta = nextEta ?? '';

    try {
      const thread = await this.client.channels.fetch(incident.threadId);
      if (thread?.isThread()) {
        const etaLine = nextEta && String(nextEta).trim() !== '' ? `Next ETA: **${nextEta}**` : null;

        await thread.send({
          content: [
            `🟡 **INCIDENT UPDATE**`,
            `Posted by: <@${postedById}>`,
            etaLine,
            '',
            updateText ?? '(no update text)'
          ]
            .filter(Boolean)
            .join('\n')
        });
      }
    } catch (err) {
      this.logger?.warn({ err }, 'Incident update: thread post failed');
    }

    return incident;
  }

  async resolve({ guildId, resolvedById, summary }) {
    const incident = this.get(guildId);
    if (!incident || incident.status !== 'OPEN') return null;

    incident.status = 'RESOLVED';
    incident.resolvedAt = Date.now();
    incident.resolvedById = resolvedById;
    incident.summary = summary ?? 'No summary provided.';

    try {
      const thread = await this.client.channels.fetch(incident.threadId);
      if (thread?.isThread()) {
        await thread.send({
          content: [
            `✅ **INCIDENT RESOLVED**`,
            `Resolved by: <@${resolvedById}>`,
            '',
            '**Summary**',
            summary ?? 'No summary provided.'
          ].join('\n')
        });
        await thread.setArchived(true, 'Incident resolved');
      }
    } catch (err) {
      this.logger?.warn({ err }, 'Incident resolve: thread update failed');
    }

    return incident;
  }
}
