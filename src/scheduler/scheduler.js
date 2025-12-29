export class Scheduler {
  constructor({ logger }) {
    this.logger = logger;
    this.jobs = new Map(); // name -> { timer, fn, intervalMs }
  }

  startInterval(name, intervalMs, fn) {
    this.stop(name);

    const timer = setInterval(async () => {
      try {
        await fn();
      } catch (err) {
        this.logger?.error({ err, name }, 'Scheduler job failed');
      }
    }, intervalMs);

    // Let Node exit cleanly when stopping the bot
    timer.unref?.();

    this.jobs.set(name, { timer, fn, intervalMs });
    this.logger?.info({ name, intervalMs }, 'Scheduler job started');
  }

  stop(name) {
    const job = this.jobs.get(name);
    if (!job) return;

    clearInterval(job.timer);
    this.jobs.delete(name);
    this.logger?.info({ name }, 'Scheduler job stopped');
  }

  stopAll() {
    for (const name of this.jobs.keys()) this.stop(name);
  }
}
