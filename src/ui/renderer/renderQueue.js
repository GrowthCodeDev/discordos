export class RenderQueue {
  constructor({ minIntervalMs = 1500, maxQueue = 50, logger }) {
    this.minIntervalMs = minIntervalMs;
    this.maxQueue = maxQueue;
    this.logger = logger;

    this.queue = new Map(); // key -> task
    this.running = false;
    this.lastRunAt = 0;
  }

  /**
   * key: string unique like `${guildId}:${screenId}`
   * task: async function that performs render
   */
  enqueue(key, task) {
    if (this.queue.size >= this.maxQueue && !this.queue.has(key)) {
      this.logger?.warn({ key, size: this.queue.size }, 'RenderQueue full - dropping new task');
      return false;
    }

    // Deduplicate: last write wins
    this.queue.set(key, task);
    this._drain().catch((err) => this.logger?.error({ err }, 'RenderQueue drain error'));
    return true;
  }

  async _drain() {
    if (this.running) return;
    this.running = true;

    try {
      while (this.queue.size > 0) {
        const now = Date.now();
        const waitMs = this.minIntervalMs - (now - this.lastRunAt);
        if (waitMs > 0) await sleep(waitMs);

        const [key, task] = this.queue.entries().next().value;
        this.queue.delete(key);

        try {
          await task();
        } catch (err) {
          this.logger?.error({ err, key }, 'Render task failed');
        }

        this.lastRunAt = Date.now();
      }
    } finally {
      this.running = false;
    }
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
