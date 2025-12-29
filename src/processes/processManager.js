import { ProcessStatus } from './types.js';
import { ProcessThread } from './processThread.js';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export class ProcessManager {
  constructor({ client, logger }) {
    this.client = client;
    this.logger = logger;
    this.thread = new ProcessThread({ client, logger });

    // guildId -> Map(procId -> proc)
    this.byGuild = new Map();
  }

  list(guildId) {
    const m = this.byGuild.get(guildId);
    if (!m) return [];
    return Array.from(m.values()).sort((a, b) => b.startedAt - a.startedAt);
  }

  get(guildId, procId) {
    return this.byGuild.get(guildId)?.get(procId) ?? null;
  }

  _ensureGuild(guildId) {
    if (!this.byGuild.has(guildId)) this.byGuild.set(guildId, new Map());
    return this.byGuild.get(guildId);
  }

  _newId() {
    // small readable id
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  async startDemoProcess({ guildId, ownerId, parentChannelId }) {
    const procId = this._newId();
    const table = this._ensureGuild(guildId);

    const proc = {
      id: procId,
      kind: 'demo',
      title: 'Demo Job',
      status: ProcessStatus.RUNNING,
      ownerId: ownerId ?? null,
      guildId,
      parentChannelId,
      threadId: null,
      startedAt: Date.now(),
      endedAt: null,
      error: null
    };

    table.set(procId, proc);

    // Create thread
    const threadName = `proc-demo-${new Date().toISOString().slice(11, 19).replaceAll(':', '')}-${procId.slice(-4)}`;
    const thread = await this.thread.createThread({
      guildId,
      parentChannelId,
      name: threadName,
      reason: 'DiscordOS demo process'
    });

    proc.threadId = thread.id;

    // Run async (don’t block interaction)
    this._runDemo(proc).catch((err) => {
      this.logger?.error({ err, procId }, 'Demo process runner crashed');
      proc.status = ProcessStatus.FAILED;
      proc.error = String(err?.message ?? err);
      proc.endedAt = Date.now();
    });

    return proc;
  }

  async cancel({ guildId, procId }) {
    const proc = this.get(guildId, procId);
    if (!proc) return false;

    if (proc.status !== ProcessStatus.RUNNING) return true;

    proc.status = ProcessStatus.CANCELED;
    proc.endedAt = Date.now();

    if (proc.threadId) {
      await this.thread.log(proc.threadId, '🛑 Process canceled by user.');
      await this.thread.close(proc.threadId, 'Canceled');
    }

    return true;
  }

  async retryDemo({ guildId, ownerId, parentChannelId, procId }) {
    const proc = this.get(guildId, procId);
    if (!proc) return null;

    // Only support retry for demo kind (for now)
    if (proc.kind !== 'demo') return null;

    return await this.startDemoProcess({ guildId, ownerId, parentChannelId });
  }

  async _runDemo(proc) {
    const { id: procId, threadId } = proc;

    await this.thread.log(threadId, `🚀 **Demo Job started** (${procId})`);
    await sleep(800);
    await this.thread.log(threadId, 'Step 1/3: Preparing…');
    await sleep(900);
    await this.thread.log(threadId, 'Step 2/3: Running…');
    await sleep(1100);

    // If canceled mid-way
    if (proc.status === ProcessStatus.CANCELED) return;

    await this.thread.log(threadId, 'Step 3/3: Finalizing…');
    await sleep(700);

    if (proc.status === ProcessStatus.CANCELED) return;

    proc.status = ProcessStatus.DONE;
    proc.endedAt = Date.now();

    await this.thread.log(threadId, '✅ **Demo Job completed**');
    await this.thread.close(threadId, 'Done');
  }
}
