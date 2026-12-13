const crypto = require("crypto");
const axios = require("axios");
const config = require("./config");

const API = "https://discord.com/api/v10";
const STATE_TTL = 10 * 60 * 1000; // 10 minutos

// Guarda os "state" gerados em memória para proteger o callback contra CSRF.
const stateStore = new Map();

function getBaseUrl() {
  return String(config.url || "").replace(/\/+$/, "");
}

function getRedirectUri() {
  return String(config.redirect_uri || `${getBaseUrl()}/callback`);
}

function getScopes() {
  return config.oauth_scopes || "identify email guilds.join";
}

function isValidId(value) {
  return /^\d{17,20}$/.test(String(value || ""));
}

function createState() {
  const now = Date.now();

  for (const [key, expiresAt] of stateStore) {
    if (expiresAt <= now) stateStore.delete(key);
  }

  const state = crypto.randomBytes(24).toString("hex");
  stateStore.set(state, now + STATE_TTL);
  return state;
}

function consumeState(state) {
  if (!state) return false;

  const key = String(state);
  const expiresAt = stateStore.get(key);
  stateStore.delete(key);

  return Boolean(expiresAt && expiresAt > Date.now());
}

/**
 * Monta a URL de autorização do Discord.
 * Pede os escopos identify/email/guilds.join. O guild_id é enviado como
 * dica; a entrada no servidor é garantida no /callback via API.
 */
function buildAuthorizeUrl(clientId, state = createState()) {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: getRedirectUri(),
    scope: getScopes(),
    prompt: "consent",
    state,
  });

  if (isValidId(config.guild_id)) {
    params.set("guild_id", config.guild_id);
    params.set("disable_guild_select", "true");
  }

  return {
    state,
    url: `https://discord.com/oauth2/authorize?${params.toString()}`,
  };
}

async function exchangeCode(clientId, code) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: config.client_secret,
    grant_type: "authorization_code",
    code: String(code),
    redirect_uri: getRedirectUri(),
  });

  const { data } = await axios.post(`${API}/oauth2/token`, body.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return data;
}

async function refreshToken(clientId, refreshTokenValue) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: config.client_secret,
    grant_type: "refresh_token",
    refresh_token: refreshTokenValue,
  });

  const { data } = await axios.post(`${API}/oauth2/token`, body.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return data;
}

async function fetchUser(accessToken, tokenType = "Bearer") {
  const { data } = await axios.get(`${API}/users/@me`, {
    headers: { Authorization: `${tokenType} ${accessToken}` },
  });

  return data;
}

/**
 * Adiciona um usuário a um servidor usando o access_token OAuth2 dele.
 * Requer escopo guilds.join na autorização e o bot no servidor de destino
 * com a permissão "Criar Convite".
 */
async function addGuildMember(guildId, userId, accessToken, botToken) {
  const { data } = await axios.put(
    `${API}/guilds/${guildId}/members/${userId}`,
    { access_token: accessToken },
    {
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  return data;
}

function hasScope(scopeString, scope) {
  if (!scopeString) return false;
  return String(scopeString).split(/\s+/).includes(scope);
}

function describeError(err) {
  const data = err?.response?.data;

  if (data?.code === 30001) return "limite de 100 servidores atingido";
  if (data?.code === 40007) return "usuário banido/sem acesso ao servidor";
  if (data?.code === 50001) return "sem acesso ao servidor";
  if (data?.code === 50013) return "bot sem permissão (Criar Convite)";
  if (data?.code === 50025) return "token OAuth inválido/expirado";
  if (data?.error === "invalid_grant") return "token revogado/expirado";
  if (data?.message) return data.message;
  if (data?.error_description) return data.error_description;

  return err?.message || "erro desconhecido";
}

module.exports = {
  getBaseUrl,
  getRedirectUri,
  getScopes,
  createState,
  consumeState,
  buildAuthorizeUrl,
  exchangeCode,
  refreshToken,
  fetchUser,
  addGuildMember,
  hasScope,
  isValidId,
  describeError,
};
