export function buildWorkflow({ name, trigger, conditions = [], actions = [] }) {
  return {
    id: `wf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    name: String(name ?? 'Workflow'),
    trigger,
    conditions,
    actions,
    enabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}
