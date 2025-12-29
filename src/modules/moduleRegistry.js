import { KernelModule } from './kernel/kernel.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';
import { VoiceModule } from './voice/voice.module.js';

export const modules = [
  new KernelModule(),
  new WorkflowsModule(),
  new VoiceModule()
];

export function initModules(ctx) {
  for (const m of modules) {
    try {
      m.init?.(ctx);
      ctx.logger?.info({ module: m.id }, 'Module initialized');
    } catch (err) {
      ctx.logger?.warn({ err, module: m.id }, 'Module init failed');
    }
  }
}
