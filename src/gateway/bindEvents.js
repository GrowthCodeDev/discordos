import ready from './events/ready.js';
import interactionCreate from './events/interactionCreate.js';
import voiceStateUpdate from './events/voiceStateUpdate.js';
import guildCreate from './events/guildCreate.js';

export function bindEvents(client, ctx) {
  client.once('clientReady', (...args) => ready(ctx, ...args));
  client.on('interactionCreate', (...args) => interactionCreate(ctx, ...args));
  client.on('voiceStateUpdate', (...args) => voiceStateUpdate(ctx, ...args));
  client.on('guildCreate', (...args) => guildCreate(ctx, ...args));
}
