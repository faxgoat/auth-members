const { EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require("discord.js");
const oauth = require("../../lib/oauth");

module.exports = {
    name: "interactionCreate",
    run: async (interaction, client) => {
        const { customId, guild } = interaction;
        if (!customId) return;
        if (!guild) return;

        if (customId === "enviarmensagem_modal") {
            const title = interaction.fields.getTextInputValue("title");
            const desc = interaction.fields.getTextInputValue("desc");
            const channel = guild.channels.cache.get(interaction.fields.getTextInputValue("channel"));

            if (!channel) {
                return interaction.reply({
                    content: `❌ **| Você ainda não colocou um id válido.**`,
                    ephemeral: true,
                });
            }

            await interaction.reply({
                content: `🔁 **| Enviando mensagem...**`,
                ephemeral: true,
            });

            const verifyUrl = `${oauth.getBaseUrl()}/verify`;

            await channel.send({
                embeds: [
                    new EmbedBuilder()
                        .setTitle(title)
                        .setDescription(desc)
                        .setColor("#5865F2")
                        .setThumbnail(guild.iconURL({ size: 256 })),
                ],
                components: [
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setURL(verifyUrl)
                            .setLabel("Verificar")
                            .setEmoji("✅")
                            .setStyle(ButtonStyle.Link)
                    ),
                ],
            });

            interaction.editReply({
                content: `✅ **| Mensagem enviada no canal: ${channel}**`,
            });
        }
    },
};
