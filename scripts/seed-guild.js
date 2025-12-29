import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';

const token = process.env.DISCORD_TOKEN;
const guildId = process.env.DISCORD_GUILD_ID;

if (!token || !guildId) {
  console.error('Missing DISCORD_TOKEN / DISCORD_GUILD_ID in .env');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);
  const guild = await client.guilds.fetch(guildId);

  console.log(`Seed target guild: ${guild.name} (${guild.id})`);
  console.log('Nothing to seed yet (DiscordOS is screen-driven).');

  await client.destroy();
  process.exit(0);
});

client.login(token);
