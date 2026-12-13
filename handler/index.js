const fs = require("fs");
const path = require("path");

module.exports = (client) => {
  const commands = [];
  const commandsFolder = path.join(__dirname, "../commands");

  if (!fs.existsSync(commandsFolder)) {
    console.error(`[COMMANDS] Pasta não encontrada: ${commandsFolder}`);
    return;
  }

  for (const entry of fs.readdirSync(commandsFolder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;

    const subfolderPath = path.join(commandsFolder, entry.name);

    for (const file of fs.readdirSync(subfolderPath)) {
      if (!file.endsWith(".js")) continue;

      try {
        const command = require(path.join(subfolderPath, file));

        if (!command?.name) continue;

        client.slashCommands.set(command.name, command);
        commands.push(toCommandData(command));
      } catch (err) {
        console.error(`[COMMANDS] Erro ao carregar ${file}:`, err);
      }
    }
  }

  const registerInGuild = (guild) =>
    guild.commands.set(commands).catch((err) => {
      console.error(`[COMMANDS] Erro ao registrar em ${guild.name}:`, err.message);
    });

  client.once("ready", async () => {
    console.log(`[COMMANDS] ${commands.length} comando(s) carregado(s).`);

    for (const guild of client.guilds.cache.values()) {
      await registerInGuild(guild);
    }
  });

  client.on("guildCreate", (guild) => registerInGuild(guild));
};

function toCommandData(command) {
  return {
    name: command.name,
    description: command.description,
    type: command.type,
    options: command.options,
    defaultMemberPermissions: command.defaultMemberPermissions,
    dmPermission: command.dmPermission,
    nameLocalizations: command.nameLocalizations,
    descriptionLocalizations: command.descriptionLocalizations,
  };
}
