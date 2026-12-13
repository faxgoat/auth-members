const { Router } = require("express");
const requestIp = require("request-ip");
const geoip = require("geoip-lite");
const { EmbedBuilder } = require("discord.js");
const config = require("../lib/config");
const oauth = require("../lib/oauth");
const { users, verified } = require("../lib/database");
const { renderLanding, renderSuccess, renderError } = require("./pages");

const app = Router();

function getClient() {
  return require("..");
}

function resolveGuild(client) {
  if (oauth.isValidId(config.guild_id)) {
    return client.guilds.cache.get(config.guild_id) || null;
  }

  if (oauth.isValidId(config.canal_logs)) {
    const channel = client.channels.cache.get(config.canal_logs);
    if (channel?.guild) return channel.guild;
    if (channel?.guildId) return client.guilds.cache.get(channel.guildId) || null;
  }

  return null;
}

function configIsReady() {
  return Boolean(
    config.client_secret &&
      !/CLIENT SECRET|COLOQUE|SUA_SECRET/i.test(config.client_secret)
  );
}

// Página inicial com o botão de verificação
app.get("/", (req, res) => {
  const client = getClient();
  const guild = resolveGuild(client);

  res.send(
    renderLanding({
      guildName: guild?.name,
      guildIcon: guild?.iconURL({ size: 128 }),
    })
  );
});

// Redireciona para a autorização OAuth2 do Discord
app.get("/verify", (req, res) => {
  const client = getClient();

  if (!client.user) {
    return res
      .status(503)
      .send(renderError({ message: "O bot ainda está iniciando. Tente novamente em instantes." }));
  }

  if (!configIsReady()) {
    return res.status(500).send(
      renderError({
        message: "O sistema de verificação ainda não foi configurado. Avise o administrador do servidor.",
      })
    );
  }

  if (!resolveGuild(client)) {
    return res.status(500).send(
      renderError({
        message: "Servidor de verificação não configurado ou o bot não está nele.",
      })
    );
  }

  const { url } = oauth.buildAuthorizeUrl(client.user.id);
  return res.redirect(url);
});

app.get("/callback", async (req, res) => {
  const client = getClient();
  const { code, state, error, error_description: errorDescription } = req.query;

  if (error) {
    return res.status(400).send(
      renderError({
        message: `A autorização foi cancelada ou recusada (${error}${errorDescription ? `: ${errorDescription}` : ""}).`,
        invite: config.invite,
      })
    );
  }

  if (!oauth.consumeState(state)) {
    return res.status(400).send(
      renderError({
        message: "Sessão de verificação inválida ou expirada. Abra o link de verificação novamente.",
        invite: config.invite,
      })
    );
  }

  if (!code) {
    return res.status(400).send(
      renderError({ message: "Código de autorização ausente. Abra o link de verificação novamente." })
    );
  }

  try {
    const token = await oauth.exchangeCode(client.user.id, code);
    const user = await oauth.fetchUser(token.access_token, token.token_type);

    let guild = resolveGuild(client);
    if (!guild && oauth.isValidId(config.guild_id)) {
      guild = await client.guilds.fetch(config.guild_id).catch(() => null);
    }
    if (!guild) {
      throw new Error(
        "Servidor principal não encontrado. Configure 'guild_id' (ou 'canal_logs') no config.json."
      );
    }

    let member = guild.members.cache.get(user.id) || null;

    // Se o usuário ainda não estiver no servidor, tenta adicionar via OAuth2 (escopo guilds.join)
    if (!member) {
      try {
        await oauth.addGuildMember(guild.id, user.id, token.access_token, client.token);
      } catch (addError) {
        console.error(
          "[AUTH] Falha ao adicionar usuário no servidor:",
          addError?.response?.data || addError.message
        );
      }

      member = await guild.members.fetch(user.id).catch(() => null);
    }

    if (!member) {
      return res.status(403).send(
        renderError({
          message:
            "Não foi possível adicionar você ao servidor. Entre pelo convite do servidor e verifique novamente.",
          invite: config.invite,
        })
      );
    }

    // Cargo de verificado
    const role = oauth.isValidId(config.cargo_verificado)
      ? guild.roles.cache.get(config.cargo_verificado) ||
        (await guild.roles.fetch(config.cargo_verificado).catch(() => null))
      : null;

    if (role) {
      await member.roles.add(role).catch((roleError) => {
        console.error(
          "[AUTH] Falha ao adicionar cargo de verificado:",
          roleError?.response?.data || roleError.message
        );
      });
    } else {
      console.warn("[AUTH] Cargo de verificado não configurado ou não encontrado no servidor.");
    }

    // Salva o refresh_token (usado depois para puxar o membro para outros servidores)
    await users.set(user.id, token.refresh_token);

    await verified.set(user.id, {
      userId: user.id,
      username: user.username,
      globalName: user.global_name || null,
      avatar: user.avatar || null,
      email: user.email || null,
      guildId: guild.id,
      scopes: token.scope || "",
      verifiedAt: Date.now(),
    });

    await sendVerificationLog(client, guild, member, user, req, token);
    await announceVerifiedUser(guild, member, user);

    return res.send(
      renderSuccess({
        guildName: guild.name,
        guildIcon: guild.iconURL({ size: 128 }),
        userName: user.global_name || user.username,
        userAvatar: user.avatar
          ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith("a_") ? "gif" : "png"}?size=64`
          : null,
      })
    );
  } catch (err) {
    console.error("[AUTH] Erro no callback:", err?.response?.data || err);

    const detail =
      err?.response?.data?.error_description ||
      err?.response?.data?.message ||
      err.message;

    return res.status(500).send(
      renderError({
        message: `Não foi possível concluir a verificação${detail ? `: ${detail}` : ". Tente novamente."}`,
        invite: config.invite,
      })
    );
  }
});

app.get("/health", (req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

async function sendVerificationLog(client, guild, member, user, req, token) {
  try {
    const channel = client.channels.cache.get(config.canal_logs);
    if (!channel || !oauth.isValidId(config.canal_logs)) return;

    const ip = requestIp.getClientIp(req) || "Desconhecido";
    const location = geoip.lookup(ip);
    const locationInfo = location
      ? [location.city, location.region, location.country].filter(Boolean).join(", ") || "Desconhecido"
      : "Não disponível";
    const deviceInfo = parseUserAgent(req.headers["user-agent"] || "");

    const embed = new EmbedBuilder()
      .setTitle(`${guild.name} | Verificado com sucesso!`)
      .setDescription(`- **O usuário <@${user.id}> foi verificado com sucesso!**`)
      .setColor("Green")
      .addFields(
        {
          name: "👤 Usuário",
          value: `${user.global_name || user.username} (\`${user.id}\`)`,
          inline: true,
        },
        {
          name: "📧 Email",
          value: user.email ? `\`${user.email}\`` : "Não fornecido",
          inline: true,
        },
        {
          name: "🔑 Escopos",
          value: `\`${token.scope || "desconhecido"}\``,
          inline: true,
        },
        {
          name: "🌎 IP",
          value: `||${ip}||`,
          inline: true,
        },
        {
          name: "📍 Localização",
          value: `\`${locationInfo}\``,
          inline: true,
        },
        {
          name: "🖥 Dispositivo",
          value: `\`${deviceInfo}\``,
          inline: true,
        }
      )
      .setThumbnail(guild.iconURL())
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error("[AUTH] Falha ao enviar log:", err?.response?.data || err.message);
  }
}

async function announceVerifiedUser(guild, member, user) {
  try {
    const channel = config.canal_boas_vindas && oauth.isValidId(config.canal_boas_vindas)
      ? guild.channels.cache.get(config.canal_boas_vindas)
      : null;
    if (!channel) return;

    await channel.send({
      content: `✅ ${member} verificou a conta **${user.global_name || user.username}** e agora tem acesso ao servidor!`,
    });
  } catch {
    // canal opcional, ignora falhas
  }
}

function parseUserAgent(userAgent) {
  if (!userAgent) return "Desconhecido";

  const osMatch = userAgent.match(/\(([^)]+)\)/);
  const browserMatch = userAgent.match(/(Opera|OPR|Edg|Chrome|Safari|Firefox|MSIE|Trident)\/([\d.]+)/);

  if (!osMatch || !browserMatch) return userAgent.slice(0, 100);

  const osParts = osMatch[1]
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  const os = osParts[0] || "Desconhecido";
  const device = osParts[1] || "";
  const browser =
    browserMatch[1] === "Trident" || browserMatch[1] === "MSIE"
      ? "Internet Explorer"
      : browserMatch[1];

  return [os, device, `${browser} ${browserMatch[2]}`].filter(Boolean).join(", ");
}

module.exports = app;
