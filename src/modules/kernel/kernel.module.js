export class KernelModule {
  constructor() {
    this.id = 'kernel';
  }

  init(ctx) {
    // Placeholder: kernel-level hooks later (metrics, health checks)
    ctx.logger?.info('KernelModule ready');
  }
}
