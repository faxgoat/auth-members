const { Client, GatewayIntentBits, Collection, Partials } = require("discord.js");

console.clear();

const client = new Client({
  intents: Object.values(GatewayIntentBits).filter((value) => typeof value === "number"),
  partials: Object.keys(Partials),
});

module.exports = client;
client.slashCommands = new Collection();

const { token, port } = require("./lib/config");

// Carrega eventos e comandos antes de logar
require("./handler/Events").run(client);
require("./handler/index")(client);

client.login(token).catch((err) => {
  console.error("🚫 Falha ao logar no Discord:", err.message);
  process.exit(1);
});

const express = require("express");
const app = express();

app.use(express.json());
app.use("/", require("./Routers/callback"));

const portHost = process.env.PORT ? Number(process.env.PORT) : port;

app.listen(portHost, () => {
  console.log(`- API Inicializada com sucesso! (porta ${portHost})`);
});

// Mantém o serviço gratuito do Render acordado (ele dorme após 15 min sem tráfego)
const renderUrl = process.env.RENDER_EXTERNAL_URL;
if (renderUrl) {
  const healthUrl = `${renderUrl.replace(/\/+$/, "")}/health`;
  const keepAlive = () => fetch(healthUrl).catch(() => {});
  setTimeout(keepAlive, 30_000);
  setInterval(keepAlive, 10 * 60 * 1000);
}

process.on("unhandledRejection", (reason) => {
  console.error("🚫 UnhandledRejection:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("🚫 UncaughtException:", error);
});
