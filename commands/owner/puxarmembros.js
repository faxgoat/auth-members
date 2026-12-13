const {
  ApplicationCommandType,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const oauth = require("../../lib/oauth");
const { users } = require("../../lib/database");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = {
  name: "puxarmembros",
  description: "Puxa todos os membros verificados para este servidor.",
  type: ApplicationCommandType.ChatInput,
  run: async (client, interaction) => {
    await interaction.deferReply({ ephemeral: true });

    const target = interaction.guild;
    if (!target) {
      return interaction.editReply({
        content: "❌ | Use este comando dentro do servidor de destino.",
      });
    }

    const me = target.members.me || (await target.members.fetchMe().catch(() => null));
    if (!me) {
      return interaction.editReply({
        content: "❌ | Não consegui carregar meu membro neste servidor.",
      });
    }

    if (!me.permissions.has(PermissionFlagsBits.CreateInstantInvite)) {
      return interaction.editReply({
        content:
          "❌ | Eu preciso da permissão **Criar Convite** neste servidor para conseguir adicionar membros.",
      });
    }

    const all = (await users.all()) || [];
    if (all.length === 0) {
      return interaction.editReply({
        content: "😢 | Nenhum membro verificado foi encontrado.",
      });
    }

    const existing = await fetchExistingMembers(target);
    const pending = all.filter((entry) => !existing.has(String(entry.ID)));
    const already = all.length - pending.length;

    if (pending.length === 0) {
      return interaction.editReply({
        content: `✅ | Todos os **${all.length}** membros verificados já estão neste servidor.`,
      });
    }

    await interaction.editReply({
      content: `🔁 | Puxando **${pending.length}** membro(s)...\n> ${already} já estavam no servidor.`,
    });

    const stats = { added: 0, failed: 0, reasons: new Map() };
    let processed = 0;

    for (const entry of pending) {
      const userId = String(entry.ID);
      const stored = entry.data;
      const refreshTokenValue =
        typeof stored === "string" ? stored : stored?.refresh_token || stored?.refreshToken;

      processed++;

      try {
        if (!refreshTokenValue) throw new Error("sem refresh token salvo");

        const token = await oauth.refreshToken(client.user.id, refreshTokenValue);

        if (token.scope && !oauth.hasScope(token.scope, "guilds.join")) {
          throw new Error("autorização sem o escopo guilds.join");
        }

        await addMemberWithRetry(target.id, userId, token.access_token, client.token);

        if (token.refresh_token) await users.set(userId, token.refresh_token);

        stats.added++;
      } catch (err) {
        stats.failed++;
        const reason = oauth.describeError(err);
        stats.reasons.set(reason, (stats.reasons.get(reason) || 0) + 1);
        console.error(
          `[PUXAR] Falha ao puxar ${userId}:`,
          err?.response?.data || err.message
        );
      }

      if (processed % 10 === 0) {
        await interaction
          .editReply({
            content:
              `🔁 | Progresso: **${processed}/${pending.length}**\n` +
              `> ✅ Adicionados: **${stats.added}**\n` +
              `> ❌ Falhas: **${stats.failed}**`,
          })
          .catch(() => {});
      }

      await sleep(400);
    }

    const embed = new EmbedBuilder()
      .setTitle("📥 Resultado do puxar membros")
      .setColor(stats.failed === 0 ? "Green" : stats.added > 0 ? "Yellow" : "Red")
      .addFields(
        { name: "✅ Adicionados", value: `\`${stats.added}\``, inline: true },
        { name: "👥 Já estavam", value: `\`${already}\``, inline: true },
        { name: "❌ Falhas", value: `\`${stats.failed}\``, inline: true },
        { name: "📋 Total verificado", value: `\`${all.length}\``, inline: true }
      )
      .setFooter({ text: target.name, iconURL: target.iconURL() })
      .setTimestamp();

    if (stats.reasons.size > 0) {
      const details = [...stats.reasons.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([reason, count]) => `• \`${count}x\` ${reason}`)
        .join("\n");

      embed.addFields({ name: "🔎 Motivos das falhas", value: details });
    }

    if (stats.added === 0 && stats.failed > 0) {
      embed.setDescription(
        "Nenhum membro pôde ser adicionado. Verifique se o bot tem a permissão **Criar Convite**, se os usuários autorizaram o escopo `guilds.join` e se eles não atingiram o limite de 100 servidores."
      );
    }

    return interaction.editReply({ content: null, embeds: [embed] });
  },
};

async function fetchExistingMembers(guild) {
  try {
    const members = await guild.members.fetch();
    return new Set(members.keys());
  } catch {
    return new Set(guild.members.cache.keys());
  }
}

async function addMemberWithRetry(guildId, userId, accessToken, botToken) {
  try {
    return await oauth.addGuildMember(guildId, userId, accessToken, botToken);
  } catch (err) {
    if (err?.response?.status !== 429) throw err;

    const retryAfter = Number(
      err.response.headers?.["retry-after"] ?? err.response.data?.retry_after ?? 1
    );

    await sleep(Math.max(1000, retryAfter * 1000));
    return oauth.addGuildMember(guildId, userId, accessToken, botToken);
  }
}
