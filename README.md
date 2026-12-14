# Auth Members

Bot de verificação via OAuth2 do Discord + comando para puxar os membros verificados para outro servidor.

## Como funciona

```
Usuário clica em /verify
        │
        ▼
Discord autoriza (identify, email, guilds.join)
        │
        ▼
/callback recebe o code e troca por access_token + refresh_token
        │
        ├─ adiciona o usuário no servidor principal (se precisar)
        ├─ entrega o cargo de verificado
        ├─ salva o refresh_token em database/users.json
        └─ envia o log no canal configurado

Depois, em outro servidor:
/puxarmembros → usa o refresh_token de cada verificado
               → gera um access_token novo
               → adiciona o usuário no servidor onde o comando foi usado
```

Arquivos principais:

| Arquivo | Função |
| --- | --- |
| `Routers/callback.js` | Rotas `/`, `/verify` e `/callback` do OAuth2 |
| `Routers/pages.js` | Páginas HTML de verificação, sucesso e erro |
| `lib/oauth.js` | Toda a lógica de OAuth2 (URL, tokens, adicionar membro) |
| `lib/database.js` | Bancos `users.json` e `verified.json` |
| `commands/auth/painelverificacao.js` | Envia o painel com o botão de verificar |
| `commands/owner/puxarmembros.js` | Puxa os verificados para o servidor atual |

## 1. Criar a aplicação no Discord

1. Acesse <https://discord.com/developers/applications> e crie/abra sua aplicação.
2. Em **OAuth2**, copie o **Client Secret**.
3. Ainda em **OAuth2 > Redirects**, adicione exatamente a URL de callback:
   - Local: `http://localhost:8080/callback`
   - Produção: `https://seudominio.com/callback`
4. Em **Bot**, ative os intents privilegiados:
   - **Server Members Intent**
   - **Message Content Intent**
   - **Presence Intent**
5. Convide o bot para **os dois servidores** (o de verificação e o de destino) com as permissões:
   - Gerenciar Cargos
   - Criar Convite
   - Ver Canais
   - Enviar Mensagens
   - Inserir Links
   - Ler Histórico de Mensagens

> O cargo do bot precisa estar **acima** do cargo de verificado.

## 2. Configurar o `config.json`

```json
{
  "token": "TOKEN_DO_BOT",
  "client_secret": "CLIENT_SECRET",
  "port": 8080,
  "url": "https://seudominio.com",
  "redirect_uri": "https://seudominio.com/callback",
  "owner": "SEU_ID",
  "guild_id": "ID_DO_SERVIDOR_DE_VERIFICACAO",
  "cargo_verificado": "ID_DO_CARGO_VERIFICADO",
  "canal_logs": "ID_DO_CANAL_DE_LOGS",
  "canal_boas_vindas": "",
  "invite": "https://discord.gg/SEU_CONVITE",
  "oauth_scopes": "identify email guilds.join"
}
```

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| `token` | sim | Token do bot |
| `client_secret` | sim | Client Secret da aplicação |
| `url` | sim | URL pública onde a API está rodando |
| `redirect_uri` | sim | Deve ser exatamente igual à URL cadastrada no portal |
| `owner` | sim | ID de quem pode usar os comandos |
| `guild_id` | sim | Servidor onde o usuário ganha o cargo ao verificar |
| `cargo_verificado` | sim | Cargo entregue após verificar |
| `canal_logs` | recomendado | Canal que recebe o embed de cada verificação |
| `canal_boas_vindas` | opcional | Canal que recebe um aviso quando alguém verifica |
| `invite` | opcional | Convite mostrado na página de erro |
| `oauth_scopes` | sim | Mantenha `identify email guilds.join` |

> Em produção use HTTPS. O Discord não aceita redirects com IP/localhost fora do seu computador. Para testes, use um túnel (Cloudflare Tunnel, ngrok etc.) e atualize `url`, `redirect_uri` e o portal.

## 3. Instalar e iniciar

```bash
cd BlanK
npm install
npm start
```

A API sobe em `http://localhost:8080` (ou na porta definida em `PORT`).
O link de verificação fica em `{url}/verify`.

## 4. Enviar o painel de verificação

No servidor de verificação, use:

```
/painel-verificacao
```

Opcionalmente escolha um canal: `/painel-verificacao canal:#verificacao`.
O painel contém um botão **Verificar** que leva para `{url}/verify`.

Também existe `/enviarmensagem`, que envia uma mensagem personalizada com o mesmo botão.

## 5. Puxar os membros verificados

No **outro servidor** (destino), com o bot presente e com a permissão **Criar Convite**:

```
/puxarmembros
```

O comando:

1. Lê todos os usuários de `database/users.json`.
2. Ignora quem já está no servidor.
3. Renova o token de cada usuário.
4. Adiciona o usuário via `PUT /guilds/{servidor}/members/{usuário}`.
5. Mostra um resumo com adicionados, já presentes e falhas.

O progresso é atualizado a cada 10 membros. O comando é restrito ao `owner` ou a quem tem a permissão **Gerenciar Servidor** no servidor onde ele é usado.

## 6. Ver informações

```
/info
```

Mostra o link de verificação, o `redirect_uri`, o servidor, o cargo, o canal de logs e o total de verificados.

## 7. Deploy no Render (grátis, URL fixa)

> **Deploy atual (já feito):**
> - URL fixa: <https://auth-members-fbq1.onrender.com>
> - Link de verificação: <https://auth-members-fbq1.onrender.com/verify>
> - Repositório: <https://github.com/faxgoat/auth-members>
> - Banco: Upstash Redis (free) — região `sa-east-1`
> - Redirect registrado no portal: `https://auth-members-fbq1.onrender.com/callback`
>
> Como o serviço foi criado por **Public Git Repository**, o Render **não** faz deploy automático a cada push. Depois de alterar o código, use **Manual Deploy → Deploy latest commit** no painel do serviço.

O Render Free não tem disco persistente: arquivos em `database/*.json` são apagados quando o serviço reinicia ou dorme. Por isso o projeto já suporta o **Upstash Redis Free** (durável) quando estas variáveis existem:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Sem elas, ele continua usando os arquivos JSON locais.

### Passo 1 — Criar o banco grátis no Upstash

1. Crie uma conta em <https://console.upstash.com>.
2. **Create Database** → escolha **Redis** → plano **Free**.
3. Copie a **REST URL** e o **REST TOKEN**.

### Passo 2 — Subir o código no GitHub

1. Crie um repositório (pode ser privado).
2. Envie o conteúdo do arquivo `auth-members-render.zip` (ele já vem sem `node_modules`, sem `config.json` e sem os tokens dos usuários).

### Passo 3 — Criar o serviço no Render

1. Crie uma conta em <https://dashboard.render.com>.
2. **New → Blueprint** → conecte o repositório.
3. O Render lê o `render.yaml` e cria o serviço **free**.
4. Preencha as variáveis de ambiente pedidas:

| Variável | Valor |
| --- | --- |
| `TOKEN` | token do bot |
| `CLIENT_SECRET` | client secret da aplicação |
| `OWNER` | seu ID do Discord |
| `GUILD_ID` | servidor de verificação |
| `CARGO_VERIFICADO` | cargo entregue após verificar |
| `CANAL_LOGS` | canal de logs |
| `UPSTASH_REDIS_REST_URL` | URL do Upstash |
| `UPSTASH_REDIS_REST_TOKEN` | token do Upstash |
| `CANAL_BOAS_VINDAS` | opcional |
| `INVITE` | opcional |

`URL` e `REDIRECT_URI` são preenchidos automaticamente com a URL do Render (`RENDER_EXTERNAL_URL`).

### Passo 4 — Atualizar o redirect no portal

Depois do deploy, copie a URL do serviço (ex.: `https://auth-members-xxxx.onrender.com`) e adicione no portal:

```
https://auth-members-xxxx.onrender.com/callback
```

### Passo 5 — Migrar os verificados que já existem

No seu PC, com as variáveis do Upstash definidas:

```powershell
$env:UPSTASH_REDIS_REST_URL="https://xxxx.upstash.io"
$env:UPSTASH_REDIS_REST_TOKEN="xxxx"
npm run migrate:upstash
```

Isso envia os `database/users.json` e `database/verified.json` atuais para o Upstash. Depois disso você pode parar o bot/túnel local.

> O Render Free dorme após 15 minutos sem tráfego inbound. O bot faz um auto-ping no `/health` a cada 10 minutos para se manter acordado. Se ainda assim dormir, use um monitor grátis (UptimeRobot, cron-job.org) apontando para `https://sua-url.onrender.com/health` a cada 5 minutos.


## Solução de problemas

| Sintoma | Causa provável |
| --- | --- |
| `invalid OAuth2 access token` / `invalid_grant` | Usuário removeu a autorização em **Configurações > Aplicativos autorizados**, ou o token expirou |
| `usuário banido/sem acesso` | Usuário banido no servidor de destino |
| `limite de 100 servidores atingido` | O usuário já está em 100 servidores (limite do Discord) |
| `bot sem permissão (Criar Convite)` | Dê a permissão **Criar Convite** ao bot no servidor de destino |
| Cargo não é entregue | Cargo do bot abaixo do cargo de verificado, ou cargo inexistente, ou falta **Gerenciar Cargos** |
| `Missing Access` | Bot fora do servidor ou sem acesso ao canal |
| Login falha com `Used disallowed intents` | Ative os intents privilegiados no portal |
| Link redireciona para erro de `redirect_uri` | `redirect_uri` diferente do cadastrado no portal |
| Usuário não é adicionado no `/callback` | O bot precisa estar no servidor principal e ter **Criar Convite** |

## Segurança

- **Nunca compartilhe** `token` e `client_secret`. Se o `config.json` já foi exposto, gere um novo token e um novo secret no portal.
- Este projeto guarda **refresh tokens** dos usuários em `database/users.json`. Quem tiver acesso a esse arquivo consegue agir em nome dos usuários dentro dos escopos autorizados. Restrinja o acesso ao servidor/arquivo.
- Os tokens só funcionam para os escopos autorizados (`identify`, `email`, `guilds.join`) e podem ser revogados pelo usuário a qualquer momento.
- Use HTTPS em produção e mantenha o `state` do OAuth habilitado (já implementado).
