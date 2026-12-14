const {
  ApplicationCommandType,
  ApplicationCommandOptionType,
  EmbedBuilder,
} = require("discord.js");
const { users, verified } = require("../../lib/database");

function entryData(entry) {
  if (entry.data && typeof entry.data === "object") return entry.data;
  return {};
}

function displayName(data, id) {
  return data.globalName || data.username || data.userId || id;
}

function sortByDate(list) {
  return list.slice().sort((a, b) => (b.verifiedAt || 0) - (a.verifiedAt || 0));
}

module.exports = {
  name: "verificados",
  description: "Mostra quantos membros estão verificados no auth.",
  type: ApplicationCommandType.ChatInput,
  options: [
    {
      name: "lista",
      description: "Mostrar a lista dos verificados (até 25).",
      type: ApplicationCommandOptionType.Boolean,
      required: false,
    },
  ],
  run: async (client, interaction) => {
    await interaction.deferReply({ ephemeral: true });

    const [verifiedEntries, userEntries] = await Promise.all([
      verified.all().catch(() => []),
      users.all().catch(() => []),
    ]);

    const verificados = (verifiedEntries || []).map((entry) => {
      const data = entryData(entry);
      const id = String(entry.ID);
      return {
        id,
        nome: displayName(data, id),
        email: data.email || null,
        verifiedAt: data.verifiedAt || 0,
      };
    });

    const comToken = (userEntries || []).length;
    const ordenados = sortByDate(verificados);
    const ultimo = ordenados[0];

    let noServidor = null;
    let foraDoServidor = null;

    if (interaction.guild) {
      const members = await interaction.guild.members
        .fetch()
        .catch(() => interaction.guild.members.cache);

      const idsNoServidor = new Set(members.keys());
      noServidor = verificados.filter((v) => idsNoServidor.has(v.id)).length;
      foraDoServidor = verificados.length - noServidor;
    }

    const embed = new EmbedBuilder()
      .setTitle("📊 Membros verificados")
      .setColor("#5865F2")
      .addFields(
        {
          name: "✅ Verificados",
          value: `\`${verificados.length}\``,
          inline: true,
        },
        {
          name: "🔑 Com refresh token",
          value: `\`${comToken}\``,
          inline: true,
        },
        {
          name: "📧 Com email salvo",
          value: `\`${verificados.filter((v) => v.email).length}\``,
          inline: true,
        }
      );

    if (noServidor !== null) {
      embed.addFields(
        {
          name: `👥 Já neste servidor`,
          value: `\`${noServidor}\``,
          inline: true,
        },
        {
          name: "🚪 Fora deste servidor",
          value: `\`${foraDoServidor}\``,
          inline: true,
        }
      );
    }

    embed.addFields({
      name: "🕒 Verificação mais recente",
      value: ultimo
        ? `<@${ultimo.id}> — <t:${Math.floor(ultimo.verifiedAt / 1000)}:f>`
        : "Nenhuma verificação registrada.",
      inline: false,
    });

    const mostrarLista = interaction.options.getBoolean("lista") === true;

    if (mostrarLista) {
      const lista = ordenados.slice(0, 25);
      embed.addFields({
        name: "📋 Lista (até 25)",
        value:
          lista
            .map((v, i) => {
              const data = v.verifiedAt
                ? ` — <t:${Math.floor(v.verifiedAt / 1000)}:d>`
                : "";
              return `\`${String(i + 1).padStart(2, "0")}.\` ${v.nome} (\`${v.id}\`)${data}`;
            })
            .join("\n") || "Nenhum verificado.",
        inline: false,
      });
    }

    embed
      .setFooter({ text: interaction.guild ? interaction.guild.name : "Auth" })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed] });
  },
};
