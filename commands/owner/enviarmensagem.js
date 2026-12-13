const { ApplicationCommandType, ModalBuilder, TextInputBuilder, ActionRowBuilder } = require("discord.js");
const { canal_logs, cargo_verificado, client_secret, url, owner } = require("../../lib/config");
const { JsonDatabase } = require("wio.db");
const db = new JsonDatabase({ databasePath:"./database/users.json" });

module.exports = {
    name:"enviarmensagem",
    description:"Envie a mensagem de verificação",
    type: ApplicationCommandType.ChatInput,
    run: async(client, interaction) => {
        const modal = new ModalBuilder()
        .setCustomId("enviarmensagem_modal")
        .setTitle("Mensagem de Verificação");

        const title = new TextInputBuilder()
        .setCustomId("title")
        .setLabel("coloque o título:")
        .setStyle(1)
        .setRequired(true)
        .setMaxLength(200);

        const desc = new TextInputBuilder()
        .setCustomId("desc")
        .setLabel("coloque a descrição:")
        .setStyle(2)
        .setMaxLength(4000)
        .setRequired(true);

        const channel = new TextInputBuilder()
        .setCustomId("channel")
        .setLabel("coloque o id do canal:")
        .setStyle(1)
        .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(title));
        modal.addComponents(new ActionRowBuilder().addComponents(desc));
        modal.addComponents(new ActionRowBuilder().addComponents(channel));

        return interaction.showModal(modal);
    }
}