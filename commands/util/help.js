const { ApplicationCommandType } = require("discord.js");

module.exports = {
    name: "help",
    description: "[🍃 Geral] Veja meus comandos.",
    type: ApplicationCommandType.ChatInput,
    run: async (client, interaction) => {
        await interaction.reply({
            content: `# Comandos
- \`/painel-verificacao\` | 🛡️ Envia o painel com o link de verificação
- \`/puxarmembros\` | 📥 Puxa os membros verificados para este servidor
- \`/enviarmensagem\` | ✉️ Envia uma mensagem personalizada com botão de verificar
- \`/info\` | ℹ️ Mostra as configurações e o link do auth
- \`/config-logs\` | 👑 Configura os canais de logs
- \`/upload\` | 🤖 Faz upload de uma key
- \`/painel-geral\` | 🤖 Envia o painel de resgatar keys
- \`/delete-key\` | 👑 Deleta uma key
- \`/keylist\` | 🍃 Lista as keys
- \`/ping\` | 🍃 Mostra o ping do bot
- \`/help\` | 🍃 Mostra esta lista`,
            ephemeral: true,
        });
    },
};
