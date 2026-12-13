const { ApplicationCommand, ApplicationCommandType, ModalBuilder, TextInputBuilder, ActionRowBuilder, EmbedBuilder, ButtonBuilder } = require("discord.js");
const fs = require('fs').promises;
const fetch = require('node-fetch');
const config = require("../../lib/config");

module.exports = {
    name:"upload",
    description:"[🤖 Poster] Upload de Key",
    type: ApplicationCommandType.ChatInput,
    run: async(client, interaction) => {
        if(!interaction.member.roles.cache.has(config.roleposter)) return interaction.reply({content:"❌ | Você não é postador para usar este comando.", ephemeral: true});

        interaction.reply({
            embeds: [
                new EmbedBuilder()
                .setTitle(`Painel Upload`)
//                .setThumbnail(`${interaction.guild.iconURL()}`)
                .setDescription(`> Olá **${interaction.user.displayName}**, aqui você pode realizar o upload de uma key que resgata um arquivo, para fazer isso é muito simples basta apenas clicar no botão abaixo e preencher o formulário que abrir e após preencher o formulário, enviar o arquivo que será enviado para pessoa que resgatou a key.`)
                .setColor(`#00FFFF`)
                .setFooter({ text: `${interaction.guild.name} - Todos os direitos reservados`, iconURL: interaction.guild.iconURL() })
                .setTimestamp()
            ],
            components: [
                new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder().setCustomId(`abrirModalUp`).setLabel(`Upar Key`).setEmoji(`1238298541374439505`).setStyle(1)
                )
            ]
        })
    }
}