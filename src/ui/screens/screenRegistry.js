import { KernelStatusScreen } from './kernelStatus.screen.js';
import { ProcessManagerScreen } from './processManager.screen.js';
import { EventBusScreen } from './eventBus.screen.js';
import { PermissionSimulatorScreen } from './permissionSimulator.screen.js';
import { IncidentScreen } from './incident.screen.js';

export const screens = [
  new KernelStatusScreen(),
  new ProcessManagerScreen(),
  new EventBusScreen(),
  new PermissionSimulatorScreen(),
  new IncidentScreen()
];
