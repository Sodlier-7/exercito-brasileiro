require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const { Client, Events, GatewayIntentBits } = require("discord.js");

const app = express();
const PORT = process.env.PORT || 3000;
const pendingBioCodes = new Map();

app.use(express.json({ limit: "10kb" }));

function createBioCode() {
  const words = [
    "lobo", "tigre", "falcao", "soldado", "escudo", "quartel", "patria",
    "capitao", "guerrilheiro", "fortaleza", "comando", "missao", "bravo",
    "vitoria", "sentinela", "batalhao", "patrono", "exercito", "altiva",
  ];
  return `eb-do-biel-${words[crypto.randomInt(words.length)]}`;
}

async function getRobloxUser(username) {
  const lookupResponse = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    signal: AbortSignal.timeout(10000),
  });
  if (!lookupResponse.ok) throw new Error("Não foi possível consultar a Roblox agora. Tente novamente.");

  const lookupData = await lookupResponse.json();
  const user = lookupData.data && lookupData.data[0];
  if (!user) return null;

  const avatarUrl = new URL("https://thumbnails.roblox.com/v1/users/avatar");
  avatarUrl.searchParams.set("userIds", user.id);
  avatarUrl.searchParams.set("size", "150x150");
  avatarUrl.searchParams.set("format", "Png");
  avatarUrl.searchParams.set("isCircular", "false");
  const avatarResponse = await fetch(avatarUrl, { signal: AbortSignal.timeout(10000) });
  if (!avatarResponse.ok) throw new Error("A conta foi encontrada, mas não foi possível carregar o avatar.");

  const avatarData = await avatarResponse.json();
  return { ...user, avatarUrl: avatarData.data && avatarData.data[0] && avatarData.data[0].imageUrl };
}

app.post("/api/roblox/bio/iniciar", async (req, res) => {
  const rawUsername = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const username = rawUsername.startsWith("@") ? rawUsername.slice(1) : rawUsername;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ error: "Informe um nome de usuário Roblox válido (3 a 20 caracteres), sem nick de exibição." });
  }

  try {
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Não encontramos esse nome de usuário Roblox. Confira a digitação e tente novamente." });

    const code = createBioCode();
    pendingBioCodes.set(String(user.id), { code, expiresAt: Date.now() + 10 * 60 * 1000 });
    return res.json({
      userId: user.id,
      username: user.name,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      code,
      expiresInMinutes: 10,
    });
  } catch (error) {
    console.error("Falha na consulta pública da Roblox:", error.message);
    return res.status(502).json({ error: error.message || "Não foi possível consultar a Roblox agora." });
  }
});

app.post("/api/roblox/bio/verificar", async (req, res) => {
  const userId = typeof req.body.userId === "string" || typeof req.body.userId === "number" ? String(req.body.userId) : "";
  const code = typeof req.body.code === "string" ? req.body.code.trim().toLowerCase() : "";
  const pending = pendingBioCodes.get(userId);

  if (!/^\d+$/.test(userId) || !/^eb-do-biel-[a-z]+$/.test(code) || !pending) {
    return res.status(400).json({ error: "Inicie a verificação informando seu usuário Roblox primeiro." });
  }
  if (pending.expiresAt < Date.now()) {
    pendingBioCodes.delete(userId);
    return res.status(410).json({ error: "O código expirou. Gere um novo código para continuar." });
  }
  if (pending.code !== code) return res.status(400).json({ error: "O código informado não corresponde ao código gerado." });

  try {
    const profileResponse = await fetch(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!profileResponse.ok) throw new Error("Não foi possível consultar a bio pública da conta. Tente novamente.");
    const profile = await profileResponse.json();
    if (typeof profile.description !== "string" || !profile.description.includes(code)) {
      return res.status(400).json({ error: "Ainda não encontramos o código na bio pública. Coloque o código na bio da Roblox e tente novamente." });
    }

    pendingBioCodes.delete(userId);
    return res.json({ success: true, username: profile.name, message: "Bio verificada com sucesso!" });
  } catch (error) {
    console.error("Falha ao verificar a bio pública da Roblox:", error.message);
    return res.status(502).json({ error: error.message || "Não foi possível verificar a bio agora." });
  }
});

function sendHomePage(_req, res) {
  res.send(`
    <!doctype html>
    <html lang="pt-br">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Início | Exército Brasileiro</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; min-height: 100vh; color: #eef5f0; background: radial-gradient(ellipse at center, #183328 0%, #101a16 48%, #0b100e 100%); font-family: Arial, Helvetica, sans-serif; }
          header { min-height: 76px; padding: 0 7%; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #ffffff18; background: #0b100ecc; }
          .brand { color: #f3f7f4; font-size: 19px; font-weight: 800; letter-spacing: 1px; }
          .brand span { display: block; margin-top: 4px; color: #a4b3aa; font-size: 10px; letter-spacing: 2px; }
          nav a { margin-left: 28px; color: #b7c5bc; font-size: 12px; font-weight: bold; letter-spacing: 1px; text-decoration: none; }
          nav a:hover { color: #42f59b; }
          main { min-height: calc(100vh - 76px); padding: 32px 20px; display: flex; align-items: center; justify-content: center; text-align: center; }
          .menu { width: min(100%, 720px); }
          .eyebrow { margin-bottom: 16px; color: #42f59b; font-size: 12px; font-weight: bold; letter-spacing: 4px; }
          h1 { margin: 0; font-size: clamp(38px, 8vw, 76px); line-height: 1; letter-spacing: 2px; }
          .subtitle { margin: 22px auto 34px; color: #b7c5bc; font-size: 17px; line-height: 1.6; }
          .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
          .button { display: inline-block; min-width: 220px; padding: 17px 24px; border: 1px solid #42f59b; border-radius: 9px; color: #07140d; background: linear-gradient(180deg, #49f5a0, #17bd69); box-shadow: 0 8px 24px #18d87535; font-size: 16px; font-weight: 800; text-decoration: none; cursor: pointer; }
          .button.secondary { color: #eaf5ee; background: #ffffff0a; box-shadow: none; }
          .button:hover { transform: translateY(-2px); filter: brightness(1.08); }
          #status { min-height: 22px; margin-top: 22px; color: #a9b8af; font-size: 14px; }
          footer { padding: 16px; color: #77877d; font-size: 11px; text-align: center; }
          @media (max-width: 600px) { header { padding: 16px 5%; align-items: flex-start; gap: 14px; flex-direction: column; } nav a { margin: 0 16px 0 0; } .button { width: min(100%, 320px); } }
        </style>
      </head>
      <body>
        <header>
          <div class="brand">EB | EXÉRCITO BRASILEIRO<span>COMUNIDADE NO ROBLOX</span></div>
          <nav><a href="/inicio">INÍCIO</a><a href="/inicio#acesso">ACESSO</a></nav>
        </header>
        <main>
          <section class="menu" id="acesso">
            <div class="eyebrow">PORTAL OFICIAL</div>
            <h1>EXÉRCITO<br>BRASILEIRO</h1>
            <p class="subtitle">Acesse o portal da comunidade e acompanhe as atividades do grupo.</p>
            <div class="buttons">
              <a class="button" href="/entrar-roblox">Entrar com Roblox</a>
              <button class="button secondary" type="button" onclick="mostrarAviso()">Acessar Discord</button>
            </div>
            <p id="status" aria-live="polite"></p>
          </section>
        </main>
        <footer>Portal da comunidade · Site em desenvolvimento</footer>
        <script>
          function mostrarAviso() {
            document.getElementById("status").textContent = "A conexão de login ainda será configurada.";
          }
        </script>
      </body>
    </html>
  `);
}

app.get("/", sendHomePage);
app.get("/inicio", sendHomePage);

app.get("/entrar-roblox", (_req, res) => {
  res.send(`
    <!doctype html>
    <html lang="pt-br">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Entrar com Roblox | Exército Brasileiro</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; min-height: 100vh; color: #eef5f0; background: radial-gradient(ellipse at center, #183328 0%, #101a16 48%, #0b100e 100%); font-family: Arial, Helvetica, sans-serif; }
          main { min-height: 100vh; padding: 32px 24px 96px; display: flex; align-items: center; justify-content: center; }
          .content { width: min(100%, 520px); }
          .eyebrow { margin-bottom: 14px; color: #42f59b; font-size: 12px; font-weight: bold; letter-spacing: 4px; }
          h1 { margin: 0 0 30px; font-size: clamp(32px, 7vw, 48px); }
          .options { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
          .option { display: block; width: min(100%, 360px); min-height: 60px; padding: 14px 22px; border: 1px solid #42f59b; border-radius: 13px; color: #07140d; background: linear-gradient(180deg, #49f5a0, #17bd69); box-shadow: 0 8px 24px #18d87535; font-size: 17px; font-weight: 800; text-align: left; text-decoration: none; cursor: pointer; }
          .option.bio { color: #eef5f0; border-color: #3d9d70; background: #ffffff12; box-shadow: none; }
          .option:hover { transform: translateY(-2px); filter: brightness(1.08); }
          .hint { display: block; margin-top: 5px; font-size: 12px; font-weight: 500; opacity: .8; }
          #status { min-height: 22px; margin-top: 18px; color: #a9b8af; font-size: 14px; }
          .back { position: fixed; left: 24px; bottom: 24px; padding: 11px 20px; border: 1px solid #ffffff40; border-radius: 24px; color: #eef5f0; background: #0b100ecc; font-size: 15px; font-weight: bold; text-decoration: none; }
          @media (max-width: 480px) { main { padding-right: 20px; padding-left: 20px; } .back { left: 16px; bottom: 16px; } }
        </style>
      </head>
      <body>
        <main><section class="content">
          <div class="eyebrow">PORTAL OFICIAL</div>
          <h1>Entrar com Roblox</h1>
          <div class="options">
            <button class="option" type="button" onclick="mostrarAviso()">↪ Entrar com Roblox</button>
            <a class="option bio" href="/roblox-entrar/entrar-pela-bio">▣ Entrar pela bio<span class="hint">Conta menor de 13 anos</span></a>
          </div>
          <p id="status" aria-live="polite"></p>
        </section></main>
        <a class="back" href="/">‹ &nbsp; Voltar</a>
        <script>function mostrarAviso() { document.getElementById("status").textContent = "A conexão de login ainda será configurada."; }</script>
      </body>
    </html>
  `);
});

app.get("/roblox-entrar/entrar-pela-bio", (_req, res) => {
  res.send(`
    <!doctype html>
    <html lang="pt-br">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Entrar pela bio | Exército Brasileiro</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; min-height: 100vh; color: #eef5f0; background: radial-gradient(ellipse at center, #183328 0%, #101a16 48%, #0b100e 100%); font-family: Arial, Helvetica, sans-serif; }
          main { width: 100%; min-height: 100vh; padding: 42px clamp(20px, 5vw, 72px) 100px; display: flex; align-items: flex-start; justify-content: flex-start; }
          .content { width: min(100%, 760px); text-align: left; }
          .eyebrow { margin-bottom: 10px; color: #42f59b; font-size: 12px; font-weight: bold; letter-spacing: 4px; }
          h1 { margin: 0 0 16px; font-size: clamp(32px, 5vw, 48px); }
          .intro { max-width: 720px; margin: 0 0 24px; color: #c1ccc5; font-size: 16px; line-height: 1.6; }
          label { display: block; margin-bottom: 9px; font-weight: 700; }
          .label-note { display: block; margin-top: 5px; color: #a9b8af; font-size: 13px; font-weight: 400; }
          .username-row { display: flex; flex-wrap: wrap; gap: 10px; width: min(100%, 600px); }
          input { flex: 1 1 260px; min-width: 0; padding: 14px 16px; border: 1px solid #52645a; border-radius: 9px; outline: none; color: #eef5f0; background: #0b100ecc; font: inherit; }
          input:focus { border-color: #42f59b; box-shadow: 0 0 0 3px #42f59b22; }
          button { padding: 13px 22px; border: 1px solid #42f59b; border-radius: 9px; color: #07140d; background: linear-gradient(180deg, #49f5a0, #17bd69); font-size: 15px; font-weight: 800; cursor: pointer; }
          button:disabled { opacity: .6; cursor: wait; }
          .profile-card { display: flex; align-items: center; gap: 20px; width: min(100%, 600px); min-height: 164px; margin-top: 24px; padding: 12px; border: 1px solid #ffffff20; border-radius: 16px; background: #ffffff0a; }
          .avatar-frame { flex: 0 0 150px; width: 150px; height: 150px; display: grid; place-items: center; overflow: hidden; border: 3px solid #17d878; border-radius: 18px; background: #303633; color: #a9b8af; text-align: center; font-size: 13px; }
          .avatar-frame img { display: none; width: 100%; height: 100%; object-fit: cover; }
          .profile-info { min-width: 0; flex: 1; }
          .profile-label { margin: 0 0 6px; color: #c5d0c9; font-size: 14px; font-weight: 700; }
          .profile-name { margin: 0 0 18px; overflow-wrap: anywhere; font-size: 24px; font-weight: 800; }
          .code-label { margin: 0 0 6px; color: #c5d0c9; font-size: 14px; font-weight: 700; }
          .code-display { margin: 0; color: #42f59b; font-size: 18px; font-weight: 800; letter-spacing: 1px; overflow-wrap: anywhere; }
          .steps { display: none; width: min(100%, 600px); margin-top: 20px; padding: 16px; border-left: 3px solid #42f59b; border-radius: 6px; background: #ffffff0a; }
          .steps p { margin: 0 0 12px; color: #c1ccc5; line-height: 1.55; }
          .verify-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
          .secondary { color: #eef5f0; border-color: #3d9d70; background: #ffffff12; }
          .message { min-height: 24px; margin-top: 14px; color: #b7c5bc; line-height: 1.5; }
          .message.error { color: #ffaaa5; }
          .message.success { color: #42f59b; }
          .redirect-status { display: none; align-items: center; gap: 10px; width: fit-content; margin-top: 14px; color: #42f59b; font-weight: 700; }
          .redirect-status.visible { display: flex; }
          .spinner { width: 18px; height: 18px; border: 2px solid #42f59b55; border-top-color: #42f59b; border-radius: 50%; animation: spin .75s linear infinite; }
          @keyframes spin { to { transform: rotate(360deg); } }
          .back { position: fixed; left: 24px; bottom: 24px; padding: 11px 20px; border: 1px solid #ffffff40; border-radius: 24px; color: #eef5f0; background: #0b100ecc; font-weight: bold; text-decoration: none; }
          .back:hover { border-color: #42f59b; }
          @media (max-width: 520px) { main { padding: 28px 18px 90px; } .profile-card { align-items: flex-start; gap: 12px; } .avatar-frame { flex-basis: 110px; width: 110px; height: 110px; } .profile-name { font-size: 19px; } .code-display { font-size: 15px; } .back { left: 16px; bottom: 16px; } }
          @media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 1.8s; } }
        </style>
      </head>
      <body>
        <main>
          <section class="content">
            <div class="eyebrow">PORTAL OFICIAL QUARTEL GERAL</div>
            <h1>Entra pela Bio</h1>
            <p class="intro">Para conseguirmos verificar sua conta da Roblox pela bio, iremos lhe gerar um código para você colocar na bio e logo em seguida apertar no botão de “Verificar”.</p>
            <form id="username-form">
              <label for="username">Informe seu usuário<span class="label-note">(Não funciona com nick de exibição)</span></label>
              <div class="username-row">
                <input id="username" name="username" type="text" placeholder="@usuario" autocomplete="off" maxlength="21" required>
                <button id="lookup-button" type="submit">Verificar</button>
              </div>
            </form>
            <section id="profile-card" class="profile-card" aria-live="polite" aria-label="Perfil Roblox" hidden>
              <div class="avatar-frame"><span id="avatar-placeholder">O avatar aparecerá aqui</span><img id="avatar" alt="Avatar da conta Roblox"></div>
              <div class="profile-info">
                <p class="profile-label">Nick no Roblox</p><p id="profile-name" class="profile-name"></p>
                <p class="code-label">Código da bio</p><p id="bio-code" class="code-display"></p>
              </div>
            </section>
            <section id="steps" class="steps">
              <p>Adicione o código acima à bio pública do seu perfil Roblox. O código expira em 10 minutos. Depois, volte aqui e confirme a bio. Nunca informe sua senha, cookie ou código de autenticação.</p>
              <div class="verify-row">
                <button id="copy-button" class="secondary" type="button">Copiar código</button>
                <button id="verify-bio-button" type="button">Verificar bio</button>
              </div>
            </section>
            <p id="message" class="message" role="status" aria-live="polite"></p>
            <div id="redirect-status" class="redirect-status" role="status" aria-live="polite">
              <span class="spinner" aria-hidden="true"></span><span>Redirecionando...</span>
            </div>
          </section>
        </main>
        <a class="back" href="/entrar-roblox">‹ &nbsp; Voltar</a>
        <script>
          const form = document.getElementById("username-form");
          const lookupButton = document.getElementById("lookup-button");
          const verifyButton = document.getElementById("verify-bio-button");
          const message = document.getElementById("message");
          let activeUserId = null;
          let activeCode = null;

          function showMessage(text, type) {
            message.textContent = text;
            message.className = "message" + (type ? " " + type : "");
          }

          form.addEventListener("submit", async (event) => {
            event.preventDefault();
            lookupButton.disabled = true;
            lookupButton.textContent = "Consultando...";
            showMessage("Consultando o usuário e carregando o avatar público da Roblox...");
            document.getElementById("steps").style.display = "none";
            document.getElementById("profile-card").hidden = true;
            document.getElementById("redirect-status").classList.remove("visible");
            activeUserId = null;
            activeCode = null;

            try {
              const response = await fetch("/api/roblox/bio/iniciar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: document.getElementById("username").value }),
              });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || "Não foi possível verificar esse usuário.");

              activeUserId = String(result.userId);
              activeCode = result.code;
              document.getElementById("profile-name").textContent = "@" + result.username;
              document.getElementById("bio-code").textContent = result.code;
              document.getElementById("profile-card").hidden = false;
              document.getElementById("steps").style.display = "block";

              const avatar = document.getElementById("avatar");
              avatar.onload = () => {
                avatar.style.display = "block";
                document.getElementById("avatar-placeholder").style.display = "none";
              };
              avatar.onerror = () => {
                avatar.style.display = "none";
                document.getElementById("avatar-placeholder").style.display = "block";
                document.getElementById("avatar-placeholder").textContent = "Avatar indisponível";
              };
              avatar.src = result.avatarUrl || "";
              showMessage("Conta encontrada. Confira se este é o seu avatar antes de continuar.");
            } catch (error) {
              showMessage(error.message, "error");
            } finally {
              lookupButton.disabled = false;
              lookupButton.textContent = "Verificar";
            }
          });

          document.getElementById("copy-button").addEventListener("click", async () => {
            if (!activeCode) return;
            try {
              await navigator.clipboard.writeText(activeCode);
              showMessage("Código copiado. Cole-o na bio pública do seu perfil Roblox.");
            } catch (_error) {
              showMessage("Não foi possível copiar automaticamente. Selecione e copie o código exibido.");
            }
          });

          verifyButton.addEventListener("click", async () => {
            if (!activeUserId || !activeCode) {
              showMessage("Informe e verifique seu usuário Roblox primeiro.", "error");
              return;
            }
            verifyButton.disabled = true;
            verifyButton.textContent = "Verificando...";
            try {
              const response = await fetch("/api/roblox/bio/verificar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: activeUserId, code: activeCode }),
              });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || "Não foi possível verificar a bio.");

              showMessage(result.message + " Conta: @" + result.username, "success");
              document.getElementById("steps").style.display = "none";
              document.getElementById("redirect-status").classList.add("visible");
              verifyButton.textContent = "Verificado";
              window.setTimeout(() => window.location.assign("/inicio"), 1500);
            } catch (error) {
              showMessage(error.message, "error");
              verifyButton.disabled = false;
              verifyButton.textContent = "Verificar bio";
            }
          });
        </script>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`Site disponível em http://localhost:${PORT}`);
});

if (process.env.DISCORD_TOKEN) {
  const bot = new Client({ intents: [GatewayIntentBits.Guilds] });
  bot.once(Events.ClientReady, (client) => {
    console.log(`Bot conectado como ${client.user.tag}`);
  });
  bot.login(process.env.DISCORD_TOKEN).catch((error) => {
    console.error("Não foi possível conectar o bot. Confira o token no .env.");
    console.error(error.message);
  });
} else {
  console.log("DISCORD_TOKEN não configurado; o site iniciará sem o bot.");
}
