const fs = require("fs");
const path = require("path");

let fileConfig = {};

try {
  fileConfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "config.json"), "utf8")
  );
} catch (err) {
  if (err.code !== "ENOENT") {
    console.warn("[CONFIG] Não foi possível ler o config.json:", err.message);
  }
}

const env = process.env;
const config = { ...fileConfig };

// Variáveis de ambiente sobrescrevem o config.json (útil no Render)
const envMap = {
  TOKEN: "token",
  DISCORD_TOKEN: "token",
  CLIENT_SECRET: "client_secret",
  OWNER: "owner",
  GUILD_ID: "guild_id",
  CARGO_VERIFICADO: "cargo_verificado",
  CANAL_LOGS: "canal_logs",
  CANAL_BOAS_VINDAS: "canal_boas_vindas",
  INVITE: "invite",
  OAUTH_SCOPES: "oauth_scopes",
  URL: "url",
  REDIRECT_URI: "redirect_uri",
  PORT: "port",
};

for (const [envKey, configKey] of Object.entries(envMap)) {
  if (env[envKey] !== undefined && env[envKey] !== "") {
    config[configKey] = env[envKey];
  }
}

// O Render informa a URL pública automaticamente
if (env.RENDER_EXTERNAL_URL) {
  config.url = env.RENDER_EXTERNAL_URL.replace(/\/+$/, "");
  config.redirect_uri = `${config.url}/callback`;
}

if (config.port) config.port = Number(config.port);

if (!config.redirect_uri && config.url) {
  config.redirect_uri = `${String(config.url).replace(/\/+$/, "")}/callback`;
}

module.exports = config;
