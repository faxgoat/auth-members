const { ActivityType } = require("discord.js");
const config = require("../../lib/config");

module.exports = {
    name: "ready",
    run: async (client) => {
        console.log("\n");
        console.log(`\x1b[32m[START]\x1b[0m - ${client.user.tag} foi iniciado`);
        console.log(`\x1b[32m[SERVIDORES]\x1b[0m - Atualmente em ${client.guilds.cache.size} servidor(es).`);
        console.log(`\x1b[32m[USUÁRIOS]\x1b[0m - Contendo ${client.users.cache.size} usuário(s).\n`);

        client.user.setActivity("verificações | /painel-verificacao", {
            type: ActivityType.Watching,
        });

        checkConfiguration(client);
    },
};

function checkConfiguration(client) {
    if (!config.guild_id) return;

    const guild = client.guilds.cache.get(config.guild_id);
    if (!guild) {
        console.warn("\x1b[33m[AVISO]\x1b[0m O bot não está no servidor configurado em `guild_id`.");
        return;
    }

    const me = guild.members.me;
    const role = guild.roles.cache.get(config.cargo_verificado);

    if (!role) {
        console.warn("\x1b[33m[AVISO]\x1b[0m O cargo de verificado configurado não existe neste servidor.");
    } else if (me && me.roles.highest.position <= role.position) {
        console.warn(
            "\x1b[33m[AVISO]\x1b[0m O cargo do bot está ABAIXO do cargo de verificado. " +
                "Arraste o cargo do bot para cima do cargo de verificado."
        );
    }

    if (config.canal_logs && !guild.channels.cache.get(config.canal_logs)) {
        console.warn("\x1b[33m[AVISO]\x1b[0m O canal de logs configurado não existe neste servidor.");
    }
}
