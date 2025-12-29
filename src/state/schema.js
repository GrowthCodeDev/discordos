export const STATE_SCHEMA_VERSION = 1;

export const Schema = {
  version: STATE_SCHEMA_VERSION,

  guild: {
    id: 'string',
    createdAt: 'number',
    updatedAt: 'number',
    security: {
      secureMode: 'boolean'
    }
  },

  process: {
    id: 'string',
    guildId: 'string',
    ownerId: 'string|null',
    status: 'RUNNING|DONE|FAILED|CANCELED',
    startedAt: 'number',
    endedAt: 'number|null',
    threadId: 'string|null'
  },

  eventBus: {
    guildId: 'string',
    limit: 'number',
    events: 'array'
  }
};
