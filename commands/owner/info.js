const { ApplicationCommandType } = require("discord.js");
const config = require("../../lib/config");
const oauth = require("../../lib/oauth");
const { users, verified } = require("../../lib/database");

module.exports = {
    name: "info",
    description: "Veja as informações do seu auth.",
    type: ApplicationCommandType.ChatInput,
    run: async (client, interaction) => {
        const total = (await users.all()).length;
        const verificados = (await verified.all()).length;
        const link = `${oauth.getBaseUrl()}/verify`;

        await interaction.reply({
            embeds: [
                {
                    title: "🛡️ Informações do Auth",
                    color: 0x5865f2,
                    fields: [
                        { name: "👑 Dono", value: `<@${config.owner}>`, inline: true },
                        { name: "🖥 Servidor", value: oauth.isValidId(config.guild_id) ? `\`${config.guild_id}\`` : "Não configurado", inline: true },
                        { name: "✅ Verificados", value: `\`${total}\` no banco / \`${verificados}\` com dados`, inline: true },
                        { name: "🎭 Cargo de verificado", value: oauth.isValidId(config.cargo_verificado) ? `<@&${config.cargo_verificado}>` : "Não configurado", inline: true },
                        { name: "📋 Canal de logs", value: oauth.isValidId(config.canal_logs) ? `<#${config.canal_logs}>` : "Não configurado", inline: true },
                        { name: "🔗 Redirect URI", value: `\`${oauth.getRedirectUri()}\``, inline: false },
                        { name: "🌐 Link de verificação", value: `\`${link}\``, inline: false },
                    ],
                    footer: { text: interaction.guild ? interaction.guild.name : "Auth" },
                    timestamp: new Date().toISOString(),
                },
            ],
            ephemeral: true,
        });
    },
};
