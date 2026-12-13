function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout({ title, body }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      color: #fff;
      background:
        radial-gradient(circle at 20% 10%, #5865f233, transparent 45%),
        radial-gradient(circle at 80% 90%, #eb459e22, transparent 45%),
        #0b0d13;
    }
    .card {
      width: 100%;
      max-width: 440px;
      padding: 32px;
      border-radius: 16px;
      background: rgba(17, 20, 28, 0.94);
      border: 1px solid #ffffff14;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
      text-align: center;
    }
    .logo {
      width: 84px;
      height: 84px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #ffffff1f;
      background: #1e2230;
      margin-bottom: 18px;
    }
    .icon {
      width: 64px;
      height: 64px;
      margin: 0 auto 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-size: 30px;
      font-weight: 700;
    }
    .icon.success { background: #10a64a22; color: #3ddc84; border: 2px solid #3ddc8455; }
    .icon.error { background: #ed424522; color: #ed4245; border: 2px solid #ed424555; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    p { margin: 0 0 10px; color: #b9c0cc; line-height: 1.55; font-size: 15px; }
    .muted { color: #7d8593; font-size: 13px; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-top: 18px;
      padding: 10px 16px;
      border-radius: 999px;
      background: #10a64a18;
      border: 1px solid #10a64a66;
      color: #6bf0a2;
      font-weight: 600;
      font-size: 14px;
    }
    .btn {
      display: inline-block;
      margin-top: 22px;
      padding: 13px 26px;
      border-radius: 10px;
      background: #5865f2;
      color: #fff;
      font-weight: 700;
      text-decoration: none;
      transition: transform .15s ease, background .15s ease;
    }
    .btn:hover { background: #4752c4; transform: translateY(-2px); }
    .verify-icon {
      width: 72px;
      height: 72px;
      margin: 0 auto 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #5865f222;
      border: 2px solid #5865f266;
      color: #8f9bff;
      font-size: 34px;
    }
  </style>
</head>
<body>
  <main class="card">${body}</main>
</body>
</html>`;
}

function renderLanding({ guildName, guildIcon }) {
  const name = guildName || "Servidor";
  const logo = guildIcon
    ? `<img class="logo" src="${escapeHtml(guildIcon)}" alt="Logo do servidor">`
    : `<div class="verify-icon">🛡️</div>`;

  return layout({
    title: `Verificação - ${name}`,
    body: `
      ${logo}
      <h1>Verifique seu acesso</h1>
      <p>Clique no botão abaixo, autorize com sua conta do Discord e libere seu acesso ao servidor <strong>${escapeHtml(name)}</strong>.</p>
      <p class="muted">Serão solicitados: identificar sua conta, seu e-mail e permissão para entrar no servidor.</p>
      <a class="btn" href="/verify">Verificar agora</a>
    `,
  });
}

function renderSuccess({ guildName, guildIcon, userName, userAvatar }) {
  const name = guildName || "Servidor";
  const logo = guildIcon
    ? `<img class="logo" src="${escapeHtml(guildIcon)}" alt="Logo do servidor">`
    : `<div class="icon success">✓</div>`;

  const userLine = userName
    ? `<p class="muted">Conectado como <strong>${escapeHtml(userName)}</strong>${userAvatar ? ` <img src="${escapeHtml(userAvatar)}" alt="" style="width:18px;height:18px;border-radius:50%;vertical-align:-4px;">` : ""}</p>`
    : "";

  return layout({
    title: "Verificação concluída",
    body: `
      ${logo}
      <div class="icon success">✓</div>
      <h1>Verificado com sucesso!</h1>
      <p>Seu acesso ao servidor <strong>${escapeHtml(name)}</strong> foi liberado.</p>
      ${userLine}
      <div class="badge">✓ Verificação concluída</div>
      <p class="muted" style="margin-top:18px;">Você já pode voltar para o Discord e fechar esta página.</p>
    `,
  });
}

function renderError({ message, invite }) {
  const inviteButton = invite
    ? `<a class="btn" href="${escapeHtml(invite)}">Entrar no servidor</a>`
    : "";

  return layout({
    title: "Falha na verificação",
    body: `
      <div class="icon error">!</div>
      <h1>Não foi possível verificar</h1>
      <p>${escapeHtml(message || "Ocorreu um erro inesperado. Tente novamente em instantes.")}</p>
      ${inviteButton}
      <p class="muted" style="margin-top:18px;">Se o problema continuar, entre em contato com o suporte do servidor.</p>
    `,
  });
}

module.exports = { renderLanding, renderSuccess, renderError };
