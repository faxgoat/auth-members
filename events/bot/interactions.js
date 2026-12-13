const { owner } = require("../../lib/config");
const { PermissionFlagsBits } = require("discord.js");

module.exports = {
    name: "interactionCreate",
    run: async (interaction, client) => {
        if (!interaction.isChatInputCommand()) return;

        const cmd = client.slashCommands.get(interaction.commandName);
        if (!cmd) return;

        const isOwner = interaction.user.id === owner;
        const isManager =
            interaction.inGuild() &&
            interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild);

        if (!isOwner && !isManager) {
            return interaction
                .reply({
                    content: "Você precisa da permissão **Gerenciar Servidor** para usar este comando.",
                    ephemeral: true,
                })
                .catch(() => {});
        }

        try {
            await cmd.run(client, interaction);
        } catch (err) {
            console.error(`[CMD] Erro em /${interaction.commandName}:`, err);

            const payload = {
                content: "❌ | Ocorreu um erro ao executar este comando.",
                ephemeral: true,
            };

            if (interaction.deferred || interaction.replied) {
                await interaction.followUp(payload).catch(() => {});
            } else {
                await interaction.reply(payload).catch(() => {});
            }
        }
    },
};
