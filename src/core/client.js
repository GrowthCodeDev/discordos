import { Client } from 'discord.js';
import { intents, partials } from './intents.js';

export function createClient() {
  return new Client({
    intents,
    partials
  });
}
