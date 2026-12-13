const { ApplicationCommand, ApplicationCommandType, ModalBuilder, TextInputBuilder, ActionRowBuilder, ApplicationCommandOptionType, ButtonBuilder, ChannelSelectMenuBuilder, ChannelType } = require("discord.js");
const fs1 = require('fs');
const fetch = require('node-fetch');
const { JsonDatabase } = require("wio.db");
const { owner } = require("../../lib/config")
const { channelsLogs } = require("../../database/index")

module.exports = {
    name:"config-logs",
    description:"[👑 Owner] Configurar as logs/canais",
    type: ApplicationCommandType.ChatInput,

    run: async (client, interaction, message) => {

        if (interaction.user.id !== owner) {
            await interaction.reply({ content: `❌ | Você não tem permissão para usar este comando!`, ephemeral: true });
            return;
        }

        const select1 = new ActionRowBuilder()
        .addComponents(
            new ChannelSelectMenuBuilder()
            .setCustomId(`channelLogsPublic`)
            .setPlaceholder(`Clique aqui para selecionar o canal logs publicas`)
            .setMinValues(1)
            .setMaxValues(1)
            .setChannelTypes(ChannelType.GuildText)
        )

        const select2 = new ActionRowBuilder()
        .addComponents(
            new ChannelSelectMenuBuilder()
            .setCustomId(`channelLogsPrivate`)
            .setPlaceholder(`Clique aqui para selecionar o canal logs privadas`)
            .setMinValues(1)
            .setMaxValues(1)
            .setChannelTypes(ChannelType.GuildText)
        )
        
        await interaction.reply({
            content: `- ${interaction.user}, Nos dois select menu abaixo você pode gerenciar as logs publicas e as logs privadas!\n- **Logs Publicas:** ${channelsLogs.get("channel_logs_public") != "" ? interaction.guild.channels.cache.get(channelsLogs.get("channel_logs_public")) : "\`Não definido ainda.\`"}\n- **Logs Privadas:** ${channelsLogs.get("channel_logs_priv") != "" ? interaction.guild.channels.cache.get(channelsLogs.get("channel_logs_priv")) : "\`Não definido ainda.\`"}\n\n> Selecione abaixo:`,
            components:[select1, select2]
        })
    }
}