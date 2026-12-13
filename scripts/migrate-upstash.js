const fs = require("fs");
const path = require("path");
const { Redis } = require("@upstash/redis");

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

if (!url || !token) {
  console.error("Defina UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN antes de rodar.");
  process.exit(1);
}

const redis = new Redis({ url, token });

function readDatabase(file) {
  try {
    return JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "database", file), "utf8")
    );
  } catch {
    return {};
  }
}

(async () => {
  const users = readDatabase("users.json");
  const verified = readDatabase("verified.json");

  const userEntries = Object.entries(users);
  const verifiedEntries = Object.entries(verified);

  if (userEntries.length > 0) {
    await redis.hset("auth:users", Object.fromEntries(userEntries));
  }

  if (verifiedEntries.length > 0) {
    await redis.hset("auth:verified", Object.fromEntries(verifiedEntries));
  }

  console.log(
    `Migração concluída: ${userEntries.length} usuário(s) e ${verifiedEntries.length} verificado(s).`
  );
})().catch((err) => {
  console.error("Erro na migração:", err);
  process.exit(1);
});
