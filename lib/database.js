const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

if (REDIS_URL && REDIS_TOKEN) {
  // Produção (Render): dados persistidos no Upstash Redis
  const { Redis } = require("@upstash/redis");
  const redis = new Redis({ url: REDIS_URL, token: REDIS_TOKEN });

  const store = (name) => ({
    async all() {
      const data = (await redis.hgetall(name)) || {};
      return Object.entries(data).map(([ID, value]) => ({ ID, data: value }));
    },
    async get(key) {
      return redis.hget(name, String(key));
    },
    async set(key, value) {
      await redis.hset(name, { [String(key)]: value });
      return value;
    },
    async delete(key) {
      await redis.hdel(name, String(key));
    },
  });

  module.exports = {
    users: store("auth:users"),
    verified: store("auth:verified"),
  };
} else {
  // Desenvolvimento local: arquivos JSON
  const { JsonDatabase } = require("wio.db");

  const users = new JsonDatabase({ databasePath: "./database/users.json" });
  const verified = new JsonDatabase({ databasePath: "./database/verified.json" });

  module.exports = { users, verified };
}
