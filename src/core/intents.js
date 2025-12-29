import { GatewayIntentBits, Partials } from 'discord.js';

export const intents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.GuildVoiceStates
];

export const partials = [Partials.Channel, Partials.Message];
