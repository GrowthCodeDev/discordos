export const DEFAULTS = {
  os: {
    categoryNames: {
      kernel: '01_KERNEL',
      system: '02_SYSTEM',
      modules: '03_MODULES'
    }
  },

  render: {
    minIntervalMs: 1500,
    maxQueue: 50
  },

  eventBus: {
    limit: 30
  },

  kernelAutoRefresh: {
    enabled: true,
    seconds: 10
  }
};
