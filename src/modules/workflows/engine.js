export async function runWorkflow(ctx, workflow, payload = {}) {
  ctx.logger?.info({ workflowId: workflow.id, trigger: workflow.trigger }, 'Workflow triggered');

  // Minimal placeholder: later, implement real action executors
  for (const action of workflow.actions ?? []) {
    ctx.logger?.info({ workflowId: workflow.id, action, payload }, 'Workflow action (stub)');
  }

  return true;
}
