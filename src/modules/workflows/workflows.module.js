export class WorkflowsModule {
  constructor() {
    this.id = 'workflows';
  }

  init(ctx) {
    // Placeholder: workflow storage + engine hookup later
    ctx.logger?.info('WorkflowsModule ready');
  }
}
