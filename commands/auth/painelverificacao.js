const {
  ApplicationCommandType,
  ApplicationCommandOptionType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType,
} = require("discord.js");
const config = require("../../lib/config");
const oauth = require("../../lib/oauth");

module.exports = {
  name: "painel-verificacao",
  description: "Envia o painel com o link de verificação.",
  type: ApplicationCommandType.ChatInput,
  options: [
    {
      name: "canal",
      description: "Canal onde o painel será enviado (padrão: canal atual).",
      type: ApplicationCommandOptionType.Channel,
      channelTypes: [ChannelType.GuildText],
      required: false,
    },
  ],
  run: async (client, interaction) => {
    if (!interaction.guild) {
      return interaction.reply({
        content: "❌ | Use este comando dentro de um servidor.",
        ephemeral: true,
      });
    }

    if (!oauth.isValidId(config.guild_id)) {
      return interaction.reply({
        content:
          "❌ | Configure o `guild_id` no `config.json` para que o link adicione o usuário ao servidor.",
        ephemeral: true,
      });
    }

    if (!config.client_secret || /CLIENT SECRET|COLOQUE|SUA_SECRET/i.test(config.client_secret)) {
      return interaction.reply({
        content: "❌ | Configure o `client_secret` no `config.json` antes de enviar o painel.",
        ephemeral: true,
      });
    }

    const channel =
      interaction.options.getChannel("canal") || interaction.channel;

    if (!channel || !channel.isTextBased()) {
      return interaction.reply({
        content: "❌ | Canal inválido para enviar o painel.",
        ephemeral: true,
      });
    }

    const verifyUrl = `${oauth.getBaseUrl()}/verify`;

    await interaction.deferReply({ ephemeral: true });

    const embed = new EmbedBuilder()
      .setTitle("🛡️ Verificação de acesso")
      .setDescription(
        `Olá! Para liberar seu acesso ao servidor **${interaction.guild.name}**, clique no botão abaixo e autorize com sua conta do Discord.\n\n` +
          `Ao verificar, você receberá o cargo de verificado automaticamente.`
      )
      .setColor("#5865F2")
      .setThumbnail(interaction.guild.iconURL({ size: 256 }))
      .setFooter({
        text: `${interaction.guild.name} • Verificação`,
        iconURL: interaction.guild.iconURL(),
      })
      .setTimestamp();

    if (!interaction.guild.iconURL()) {
      embed.setThumbnail(client.user.displayAvatarURL({ size: 256 }));
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel("Verificar")
        .setEmoji("✅")
        .setStyle(ButtonStyle.Link)
        .setURL(verifyUrl)
    );

    try {
      const message = await channel.send({ embeds: [embed], components: [row] });

      await interaction.editReply({
        content: `✅ | Painel de verificação enviado em ${message.channel}.`,
      });
    } catch (err) {
      console.error("[PAINEL] Erro ao enviar painel:", err?.response?.data || err.message);

      await interaction.editReply({
        content:
          "❌ | Não consegui enviar o painel. Verifique se tenho permissão de **Enviar Mensagens** e **Inserir Links** no canal.",
      });
    }
  },
};
