const { ApplicationCommand, ApplicationCommandType, ModalBuilder, TextInputBuilder, ActionRowBuilder, ApplicationCommandOptionType, EmbedBuilder, ButtonBuilder } = require("discord.js");
const fs1 = require('fs');
const fetch = require('node-fetch');
const config = require("../../lib/config");
const { owner } = require("../../lib/config")
const { JsonDatabase } = require("wio.db");
const db = new JsonDatabase({databasePath:"./database/postagem.json"});

module.exports = {
    name:"painel-geral",
    description:"[🤖 Poster] Envie o Painel Geral.",
    type: ApplicationCommandType.ChatInput,
    run:async(client, interaction) => {

        if(!interaction.member.roles.cache.has(config.roleposter)) return interaction.reply({content:"❌ | Você não é postador para usar este comando.", ephemeral: true});

        await interaction.reply({content:`🔁 | Enviando o painel...`, ephemeral:true});
        await interaction.channel.send({
            embeds:[
                new EmbedBuilder()
                .setTitle(`## Resgatar Keys - ${interaction.guild.name}`)
                .setThumbnail(interaction.guild.iconURL())
                .setFooter({text:`${interaction.guild.name} - Todos os Direitos Reservados`, iconURL: interaction.guild.iconURL()})
                .setTimestamp()
                .setDescription(`Olá, seja bem-vindo ao **Painel de resgatar Keys da ${interaction.guild.name}!**\n\nInstruções: Clique no botão abaixo e digite a Key desejada para ser resgatada!`)
            ],
            components:[
                new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                    .setLabel("Resgatar Key")
                    .setEmoji("1243345210277363743")
                    .setStyle(3)
                    .setCustomId("resgatarkey_geral")
                )
                
            ]
        });

        interaction.editReply({content:`✅ | Painel enviado com sucesso!`, ephemeral:true});
    }}