require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const { Client, Events, GatewayIntentBits } = require("discord.js");

const app = express();
const PORT = process.env.PORT || 3000;
const ROBLOX_GROUP_ID = 149780285;
const ROBLOX_GROUP_URL = "https://www.roblox.com/pt/communities/149780285/EB-Ex-rcito-Brasileiro-do-soldado";
const pendingBioCodes = new Map();
let cachedRoles = null;
let rolesCacheExpiresAt = 0;

app.use(express.json({ limit: "10kb" }));

function createBioCode() {
  const words = ["lobo", "tigre", "falcao", "soldado", "escudo", "quartel", "patria", "capitao", "fortaleza", "comando", "missao", "bravo", "vitoria", "sentinela", "batalhao", "exercito", "altiva"];
  return `eb-do-biel-${words[crypto.randomInt(words.length)]}`;
}

async function getRobloxUser(username) {
  const response = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Não foi possível consultar a Roblox agora. Tente novamente.");
  const result = await response.json();
  const user = result.data && result.data[0];
  if (!user) return null;

  const avatarEndpoint = new URL("https://thumbnails.roblox.com/v1/users/avatar");
  avatarEndpoint.searchParams.set("userIds", user.id);
  avatarEndpoint.searchParams.set("size", "150x150");
  avatarEndpoint.searchParams.set("format", "Png");
  avatarEndpoint.searchParams.set("isCircular", "false");
  const avatarResponse = await fetch(avatarEndpoint, { signal: AbortSignal.timeout(10000) });
  if (!avatarResponse.ok) throw new Error("A conta foi encontrada, mas não foi possível carregar o avatar.");
  const avatar = await avatarResponse.json();
  return { ...user, avatarUrl: avatar.data && avatar.data[0] && avatar.data[0].imageUrl };
}

async function getGroupMembership(userId, username) {
  const response = await fetch(`https://groups.roblox.com/v2/users/${encodeURIComponent(userId)}/groups/roles`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Não foi possível consultar os grupos públicos deste perfil.");
  const result = await response.json();
  const membership = (result.data || []).find((item) => Number(item.group && item.group.id) === ROBLOX_GROUP_ID);
  if (!membership || !membership.role) return { isGroupMember: false, roleName: null, rank: `Não está no grupo · ${username}` };
  const roleName = String(membership.role.name || "Membro").trim();
  const bracketedRank = roleName.match(/\[[^\]]+\]/);
  return { isGroupMember: true, roleName, rank: `${bracketedRank ? bracketedRank[0] : roleName} ${username}` };
}

async function getGroupRoles() {
  if (cachedRoles && rolesCacheExpiresAt > Date.now()) return cachedRoles;
  const response = await fetch(`https://groups.roblox.com/v1/groups/${ROBLOX_GROUP_ID}/roles`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Não foi possível carregar a hierarquia pública do grupo.");
  const result = await response.json();
  cachedRoles = (result.roles || []).map((role) => ({
    name: String(role.name || "Cargo"),
    rank: Number(role.rank) || 0,
    memberCount: Number(role.memberCount) || 0,
  })).sort((a, b) => a.rank - b.rank);
  rolesCacheExpiresAt = Date.now() + 5 * 60 * 1000;
  return cachedRoles;
}

app.get("/api/roblox/hierarquia", async (_req, res) => {
  try {
    res.set("Cache-Control", "public, max-age=60");
    res.json({ roles: await getGroupRoles() });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível carregar a hierarquia." });
  }
});

app.post("/api/roblox/bio/iniciar", async (req, res) => {
  const rawUsername = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const username = rawUsername.startsWith("@") ? rawUsername.slice(1) : rawUsername;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Informe um nome de usuário Roblox válido (3 a 20 caracteres)." });
  try {
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Não encontramos esse nome de usuário Roblox." });
    const code = createBioCode();
    pendingBioCodes.set(String(user.id), { code, avatarUrl: user.avatarUrl, expiresAt: Date.now() + 10 * 60 * 1000 });
    res.json({ userId: user.id, username: user.name, avatarUrl: user.avatarUrl, code });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível consultar a Roblox." });
  }
});

app.post("/api/roblox/bio/verificar", async (req, res) => {
  const userId = String(req.body.userId || "");
  const code = typeof req.body.code === "string" ? req.body.code.trim().toLowerCase() : "";
  const pending = pendingBioCodes.get(userId);
  if (!/^\d+$/.test(userId) || !/^eb-do-biel-[a-z]+$/.test(code) || !pending) return res.status(400).json({ error: "Inicie a verificação informando seu usuário Roblox primeiro." });
  if (pending.expiresAt < Date.now()) {
    pendingBioCodes.delete(userId);
    return res.status(410).json({ error: "O código expirou. Gere um novo código." });
  }
  if (pending.code !== code) return res.status(400).json({ error: "O código informado não corresponde ao código gerado." });
  try {
    const profileResponse = await fetch(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`, { signal: AbortSignal.timeout(10000) });
    if (!profileResponse.ok) throw new Error("Não foi possível consultar a bio pública da conta.");
    const profile = await profileResponse.json();
    if (typeof profile.description !== "string" || !profile.description.toLowerCase().includes(code)) return res.status(400).json({ error: "Não encontramos o código na bio pública. Confira e tente novamente." });
    let group = { isGroupMember: false, roleName: null, rank: `Não está no grupo · ${profile.name}` };
    try {
      group = await getGroupMembership(userId, profile.name);
    } catch (error) {
      console.warn("Não foi possível consultar o cargo do grupo:", error.message);
      group = { isGroupMember: false, roleName: null, rank: `Cargo indisponível · ${profile.name}` };
    }
    pendingBioCodes.delete(userId);
    res.json({ success: true, userId, username: profile.name, avatarUrl: pending.avatarUrl, ...group, message: "Bio verificada com sucesso!" });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível verificar a bio." });
  }
});

app.get("/", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Exército Brasileiro</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;color:#eef5f0;background:radial-gradient(ellipse at center,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}header{min-height:76px;padding:0 7%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff18;background:#0b100ecc}.brand{color:#f3f7f4;font-size:19px;font-weight:800;letter-spacing:1px}.brand span{display:block;margin-top:4px;color:#a4b3aa;font-size:10px;letter-spacing:2px}nav a{color:#b7c5bc;font-size:12px;font-weight:bold;letter-spacing:1px;text-decoration:none}nav a:hover{color:#42f59b}main{min-height:calc(100vh - 76px);padding:32px 20px;display:flex;align-items:center;justify-content:center;text-align:center}.menu{width:min(100%,720px)}.eyebrow{margin-bottom:16px;color:#42f59b;font-size:12px;font-weight:bold;letter-spacing:4px}h1{margin:0;font-size:clamp(38px,8vw,76px);line-height:1;letter-spacing:2px}.subtitle{margin:22px auto 34px;color:#b7c5bc;font-size:17px;line-height:1.6}.buttons{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}.button{display:inline-block;min-width:220px;padding:17px 24px;border:1px solid #42f59b;border-radius:9px;color:#07140d;background:linear-gradient(180deg,#49f5a0,#17bd69);box-shadow:0 8px 24px #18d87535;font-size:16px;font-weight:800;text-decoration:none;cursor:pointer}.button.secondary{color:#eaf5ee;background:#ffffff0a;box-shadow:none}#status{min-height:22px;margin-top:22px;color:#a9b8af;font-size:14px}footer{padding:16px;color:#77877d;font-size:11px;text-align:center}@media(max-width:600px){header{padding:16px 5%}.button{width:min(100%,320px)}}
</style></head><body><header><div class="brand">EB | EXÉRCITO BRASILEIRO<span>COMUNIDADE NO ROBLOX</span></div><nav><a href="#acesso">ACESSO</a></nav></header><main><section class="menu" id="acesso"><div class="eyebrow">PORTAL OFICIAL</div><h1>EXÉRCITO<br>BRASILEIRO</h1><p class="subtitle">Acesse o portal da comunidade e acompanhe as atividades do grupo.</p><div class="buttons"><a class="button" href="/entrar-roblox">Entrar com Roblox</a><button class="button secondary" type="button" onclick="document.getElementById('status').textContent='A conexão de login ainda será configurada.'">Acessar Discord</button></div><p id="status" aria-live="polite"></p></section></main><footer>Portal da comunidade · Site em desenvolvimento</footer></body></html>`);
});

const dashboardCss = `*{box-sizing:border-box}body{margin:0;min-height:100vh;color:#edf5f0;background:#111412;font-family:Arial,Helvetica,sans-serif}.sidebar{position:fixed;inset:0 auto 0 0;width:276px;padding:20px 14px;background:linear-gradient(180deg,#252b29,#151b18);border-right:1px solid #ffffff14}.side-header{display:flex;align-items:center;min-height:48px;padding:2px 3px 17px;border-bottom:1px dashed #23c87588}.side-title{font-size:18px;font-weight:900;letter-spacing:.3px}.account-card{margin-top:20px;padding:11px;border:1px solid #28cf7a8a;border-radius:18px;background:#121916}.account-row{display:flex;align-items:center;gap:10px}.account-avatar,.welcome-avatar{overflow:hidden;display:grid;place-items:center;border:2px solid #22d77a;background:#25302a;color:#43ee91;font-weight:900}.account-avatar{width:43px;height:43px;flex:0 0 43px;border-radius:12px}.account-avatar img,.welcome-avatar img{width:100%;height:100%;object-fit:cover;display:none}.account-name{margin:0 0 3px;font-size:14px;font-weight:800}.account-rank{margin:0;color:#aebbb2;font-size:12px}.side-nav{display:grid;gap:7px;margin-top:22px}.side-nav a{padding:11px 12px;border-radius:10px;color:#bdc9c1;font-size:14px;font-weight:700;text-decoration:none}.side-nav a.active,.side-nav a:hover{color:#45ee98;background:#ffffff0c}.main-area{min-height:100vh;margin-left:276px}.topbar{height:68px;display:flex;align-items:center;justify-content:flex-end;padding:0 34px;border-bottom:1px solid #ffffff12}.topbar a{color:#c5d0c9;font-size:12px;font-weight:800;text-decoration:none}.dashboard{width:min(100%,1120px);margin:auto;padding:30px 34px 60px}.page-title{display:flex;align-items:center;gap:14px;margin:0 0 28px;font-size:34px}.home-icon{width:52px;height:52px;display:grid;place-items:center;border:1px solid #75ffc0;border-radius:50%;color:#062214;background:linear-gradient(145deg,#55ffad,#0dc66b)}.underline{width:56px;height:4px;margin-top:-20px;margin-bottom:28px;background:#19e77b}.grid{display:grid;grid-template-columns:1.5fr 1fr;gap:22px}.welcome,.hierarchy-card{padding:18px;border:1px solid #16864c88;border-radius:19px;background:#121916}.welcome{display:flex;align-items:center;gap:14px;min-height:145px}.welcome-avatar{width:56px;height:56px;flex:0 0 56px;border-radius:15px}.welcome h2{margin:0 0 8px;font-size:21px}.welcome p{margin:0;color:#98d9b5;font-weight:700}.hierarchy-card{display:flex;flex-direction:column;justify-content:center;color:inherit;text-decoration:none;border-color:#ffffff20}.hierarchy-card:hover{border-color:#24d77c}.hierarchy-card strong{margin:10px 0 6px}.hierarchy-card span{color:#a1ada5;font-size:13px}.roles{display:grid;gap:10px}.role{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:1px solid #ffffff18;border-radius:12px;background:#171c19}.role-name{font-weight:800}.role-count{color:#42f59b;font-size:13px}.muted{color:#aebbb3}.error{color:#ffaaa5}@media(max-width:760px){.sidebar{position:relative;width:100%;padding:12px 14px}.main-area{margin-left:0}.side-nav{display:flex;margin-top:10px}.topbar{height:48px}.dashboard{padding:22px 16px}}@media(max-width:600px){.grid{grid-template-columns:1fr}.page-title{font-size:29px}}`;

function renderDashboard(req, res, content, title) {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Quartel Geral</title><style>${dashboardCss}</style></head><body><aside class="sidebar"><div class="side-header"><div class="side-title">Quartel Geral</div></div><section class="account-card"><div class="account-row"><div class="account-avatar"><span id="fallback">?</span><img id="sidebar-avatar" alt=""></div><div><p id="sidebar-name" class="account-name">Verificando...</p><p id="sidebar-rank" class="account-rank">Carregando cargo</p></div></div></section><nav class="side-nav"><a href="/inicio" class="${title === "Início" ? "active" : ""}">⌂ &nbsp; Início</a><a href="/hierarquia" class="${title === "Hierarquia" ? "active" : ""}">♧ &nbsp; Hierarquia</a></nav></aside><div class="main-area"><header class="topbar"><a href="/">SAIR PARA O PORTAL</a></header><main class="dashboard">${content}</main></div><script>
(()=>{let account;try{account=JSON.parse(sessionStorage.getItem("ebVerifiedRoblox")||"null")}catch(_e){}if(!account||typeof account.username!=="string"){location.replace("/entrar-roblox?retorno="+encodeURIComponent(location.pathname));return}const rank=account.rank||"Cargo indisponível";document.getElementById("sidebar-name").textContent=account.username;document.getElementById("sidebar-rank").textContent=rank;const img=document.getElementById("sidebar-avatar");if(account.avatarUrl&&account.avatarUrl.startsWith("https://")){img.onload=()=>{img.style.display="block";document.getElementById("fallback").style.display="none"};img.src=account.avatarUrl}const welcome=document.getElementById("welcome-name"),welcomeRank=document.getElementById("welcome-rank"),welcomeAvatar=document.getElementById("welcome-avatar");if(welcome)welcome.textContent="Olá, "+account.username;if(welcomeRank)welcomeRank.textContent=rank;if(welcomeAvatar&&account.avatarUrl){welcomeAvatar.onload=()=>{welcomeAvatar.style.display="block";document.getElementById("welcome-fallback").style.display="none"};welcomeAvatar.src=account.avatarUrl}if(document.getElementById("roles"))loadRoles()})();
async function loadRoles(){const list=document.getElementById("roles");try{const response=await fetch("/api/roblox/hierarquia");const data=await response.json();if(!response.ok)throw Error(data.error);list.replaceChildren();for(const role of data.roles){const row=document.createElement("article");row.className="role";const name=document.createElement("span");name.className="role-name";name.textContent=role.name+" · ordem "+role.rank;const count=document.createElement("span");count.className="role-count";count.textContent=Number(role.memberCount).toLocaleString("pt-BR")+" membros";row.append(name,count);list.append(row)}if(!data.roles.length)list.textContent="Nenhum cargo público encontrado."}catch(error){list.textContent=error.message;list.className="roles error"}}
</script></body></html>`);
}

app.get("/inicio", (req, res) => renderDashboard(req, res, `<h1 class="page-title"><span class="home-icon">⌂</span>Início</h1><div class="underline"></div><section class="grid"><article class="welcome"><div class="welcome-avatar"><span id="welcome-fallback">?</span><img id="welcome-avatar" alt=""></div><div><h2 id="welcome-name">Carregando...</h2><p id="welcome-rank">Consultando grupo...</p></div></article><a class="hierarchy-card" href="/hierarquia"><strong>Hierarquia</strong><span>Ver cargos e quantidades de membros</span></a></section>`, "Início"));
app.get("/hierarquia", (req, res) => renderDashboard(req, res, `<h1 class="page-title"><span class="home-icon">♧</span>Hierarquia</h1><div class="underline"></div><h2>Cargos do grupo</h2><p class="muted">Cargos em ordem crescente e quantidade de membros em cada um.</p><section id="roles" class="roles"><p class="muted">Carregando cargos...</p></section><p class="muted">A lista mostra cargos e totais públicos, sem expor nomes individuais. <a href="${ROBLOX_GROUP_URL}" target="_blank" rel="noopener noreferrer">Abrir grupo oficial</a>.</p>`, "Hierarquia"));

app.get("/entrar-roblox", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0b100e"><title>Entrar com Roblox | Quartel Geral</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:28px;display:grid;place-items:center;color:#eef5f0;background:radial-gradient(ellipse at 50% 35%,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}.auth-card{width:min(100%,560px);padding:clamp(26px,6vw,48px);border:1px solid #ffffff1b;border-radius:24px;background:linear-gradient(145deg,#17241dE8,#101713F5);box-shadow:0 24px 80px #0007,0 0 0 1px #42f59b0d;backdrop-filter:blur(14px)}.brand-mark{width:52px;height:52px;display:grid;place-items:center;margin-bottom:28px;border:1px solid #44f59a88;border-radius:16px;color:#42f59b;background:#42f59b12;font-size:22px;font-weight:900}.eyebrow{margin:0 0 10px;color:#42f59b;font-size:11px;font-weight:800;letter-spacing:3px;text-transform:uppercase}h1{margin:0;color:#f2f7f3;font-size:clamp(30px,7vw,42px);line-height:1.12;letter-spacing:-1px}.lead{margin:13px 0 28px;color:#aab8af;font-size:15px;line-height:1.6}.options{display:grid;gap:13px}.option{position:relative;display:flex;align-items:center;gap:15px;width:100%;min-height:78px;padding:15px 18px;border:1px solid #ffffff20;border-radius:15px;color:#eff8f2;background:#ffffff08;text-align:left;text-decoration:none;cursor:pointer;transition:transform .18s ease,border-color .18s ease,background .18s ease,box-shadow .18s ease}.option:hover{transform:translateY(-2px);border-color:#42f59b88;background:#42f59b0d;box-shadow:0 10px 28px #0003}.option.primary{border-color:#42f59b;background:linear-gradient(120deg,#49f5a0,#19bf6b);color:#07140d;box-shadow:0 10px 28px #18d87527}.option.primary:hover{background:linear-gradient(120deg,#65ffb1,#20d77b);box-shadow:0 12px 32px #18d87545}.option-icon{width:44px;height:44px;display:grid;place-items:center;flex:0 0 44px;border-radius:12px;background:#07140d15;font-size:20px;font-weight:900}.option:not(.primary) .option-icon{color:#42f59b;background:#42f59b12}.option-copy{display:grid;gap:4px}.option-title{font-size:16px;font-weight:800}.option-description{color:inherit;opacity:.72;font-size:13px;font-weight:400}.arrow{margin-left:auto;font-size:22px;opacity:.75}.notice{min-height:20px;margin:16px 0 0;color:#ffcf80;font-size:13px;line-height:1.5}.back{display:inline-flex;align-items:center;gap:9px;margin-top:25px;color:#aebbb3;font-size:14px;font-weight:700;text-decoration:none;transition:color .15s}.back:hover{color:#42f59b}.back-arrow{font-size:18px}@media(max-width:480px){body{padding:16px}.auth-card{padding:26px 21px;border-radius:20px}.option{min-height:72px;padding:13px}.option-icon{width:40px;height:40px;flex-basis:40px}}
</style></head><body><main class="auth-card"><div class="brand-mark" aria-hidden="true">EB</div><p class="eyebrow">Portal oficial · Quartel Geral</p><h1>Entrar com Roblox</h1><p class="lead">Escolha uma opção para continuar para sua conta. A verificação pela bio não pede sua senha.</p><div class="options"><button class="option primary" type="button" id="roblox-login"><span class="option-icon" aria-hidden="true">↗</span><span class="option-copy"><span class="option-title">Entrar com Roblox</span><span class="option-description">Login oficial da Roblox</span></span><span class="arrow" aria-hidden="true">›</span></button><a class="option" href="/roblox-entrar/entrar-pela-bio"><span class="option-icon" aria-hidden="true">✓</span><span class="option-copy"><span class="option-title">Entrar pela bio</span><span class="option-description">Verifique seu perfil usando um código temporário</span></span><span class="arrow" aria-hidden="true">›</span></a></div><p id="notice" class="notice" aria-live="polite"></p><a class="back" href="/"><span class="back-arrow" aria-hidden="true">←</span>Voltar ao portal</a></main><script>document.getElementById("roblox-login").addEventListener("click",()=>{document.getElementById("notice").textContent="O login oficial da Roblox ainda está sendo configurado. Use a verificação pela bio por enquanto."})</script></body></html>`);
});

app.get("/roblox-entrar/entrar-pela-bio", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0b100e"><title>Entrar pela bio | Quartel Geral</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:26px;display:grid;place-items:center;color:#eef5f0;background:radial-gradient(ellipse at 50% 35%,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}.auth-card{width:min(100%,760px);padding:clamp(24px,5vw,44px);border:1px solid #ffffff1b;border-radius:24px;background:linear-gradient(145deg,#17241deF,#101713F7);box-shadow:0 24px 80px #0007,0 0 0 1px #42f59b0d;backdrop-filter:blur(14px)}.brand-row{display:flex;align-items:center;gap:13px;margin-bottom:27px}.brand-mark{width:46px;height:46px;display:grid;place-items:center;border:1px solid #44f59b88;border-radius:14px;color:#42f59b;background:#42f59b12;font-weight:900}.brand-caption{color:#42f59b;font-size:11px;font-weight:800;letter-spacing:2.6px;text-transform:uppercase}.brand-subcaption{margin-top:5px;color:#7f9186;font-size:12px}.eyebrow{margin:0 0 9px;color:#42f59b;font-size:11px;font-weight:800;letter-spacing:3px;text-transform:uppercase}h1{margin:0;font-size:clamp(32px,6vw,46px);line-height:1.12;letter-spacing:-1px}.intro{max-width:640px;margin:13px 0 28px;color:#aebbb3;font-size:15px;line-height:1.65}.form-label{display:block;margin-bottom:10px;font-size:14px;font-weight:800}.label-note{display:block;margin-top:5px;color:#85948b;font-size:12px;font-weight:400}.username-row{display:flex;gap:10px;width:min(100%,620px)}input{width:100%;min-width:0;padding:14px 16px;border:1px solid #43554a;border-radius:12px;outline:none;color:#f3f7f4;background:#0b100e99;font:inherit;transition:border-color .15s,box-shadow .15s}input::placeholder{color:#728078}input:focus{border-color:#42f59b;box-shadow:0 0 0 3px #42f59b20}.button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:49px;padding:12px 20px;border:1px solid #42f59b;border-radius:12px;color:#07140d;background:linear-gradient(135deg,#49f5a0,#17bd69);box-shadow:0 8px 22px #18d87524;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer;transition:transform .15s,filter .15s,box-shadow .15s}.button:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.08);box-shadow:0 11px 26px #18d87535}.button:disabled{opacity:.62;cursor:wait}.profile-card{display:flex;align-items:center;gap:20px;width:min(100%,620px);margin-top:22px;padding:13px;border:1px solid #ffffff20;border-radius:17px;background:#ffffff08}.avatar-frame{width:132px;height:132px;flex:0 0 132px;display:grid;place-items:center;overflow:hidden;border:2px solid #27df83;border-radius:16px;background:#252e29;color:#a5b4aa;text-align:center;font-size:12px}.avatar-frame img{display:none;width:100%;height:100%;object-fit:cover}.profile-info{min-width:0}.profile-label{margin:0 0 5px;color:#9eaca3;font-size:12px;font-weight:700}.profile-name{margin:0 0 16px;overflow-wrap:anywhere;font-size:20px;font-weight:800}.code-label{margin:0 0 6px;color:#9eaca3;font-size:12px;font-weight:700}.code-display{margin:0;color:#42f59b;font-size:clamp(16px,3vw,20px);font-weight:900;letter-spacing:.7px;overflow-wrap:anywhere}.steps{display:none;width:min(100%,620px);margin-top:16px;padding:17px;border:1px solid #ffffff15;border-left:3px solid #42f59b;border-radius:12px;background:#ffffff07}.steps p{margin:0 0 14px;color:#b6c2ba;font-size:13px;line-height:1.6}.verify-row{display:flex;flex-wrap:wrap;gap:10px}.button.secondary{color:#eaf5ee;border-color:#ffffff30;background:#ffffff0a;box-shadow:none}.message{min-height:22px;margin:12px 0 0;color:#aebbb3;font-size:13px;line-height:1.5}.message.error{color:#ffaaa5}.message.success{color:#42f59b}.redirect-status{display:none;align-items:center;gap:10px;margin-top:13px;color:#42f59b;font-size:14px;font-weight:800}.redirect-status.visible{display:flex}.spinner{width:18px;height:18px;border:2px solid #42f59b44;border-top-color:#42f59b;border-radius:50%;animation:spin .75s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.back{display:inline-flex;align-items:center;gap:8px;margin-top:22px;color:#aebbb3;font-size:13px;font-weight:700;text-decoration:none}.back:hover{color:#42f59b}@media(max-width:520px){body{padding:14px}.auth-card{padding:23px 18px;border-radius:19px}.username-row{flex-direction:column}.username-row .button{width:100%}.profile-card{align-items:flex-start;gap:13px}.avatar-frame{width:96px;height:96px;flex-basis:96px;border-radius:13px}.profile-name{font-size:17px;margin-bottom:13px}.steps{padding:14px}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
</style></head><body><main class="auth-card"><div class="brand-row"><div class="brand-mark" aria-hidden="true">EB</div><div><div class="brand-caption">Portal oficial</div><div class="brand-subcaption">Quartel Geral · Verificação Roblox</div></div></div><p class="eyebrow">Acesso seguro</p><h1>Entrar pela bio</h1><p class="intro">Informe seu nome de usuário Roblox. Vamos mostrar seu avatar e gerar um código temporário para você colocar na bio pública. Não pedimos senha, cookie nem código de autenticação.</p><form id="username-form"><label class="form-label" for="username">Nome de usuário Roblox<span class="label-note">Use seu usuário, não o nome de exibição.</span></label><div class="username-row"><input id="username" name="username" type="text" placeholder="@usuario" autocomplete="off" maxlength="21" required><button class="button" id="lookup-button" type="submit"><span aria-hidden="true">⌕</span>Verificar perfil</button></div></form><section id="profile-card" class="profile-card" aria-label="Perfil Roblox" hidden><div class="avatar-frame"><span id="avatar-placeholder">O avatar aparecerá aqui</span><img id="avatar" alt="Avatar Roblox"></div><div class="profile-info"><p class="profile-label">Nick no Roblox</p><p id="profile-name" class="profile-name"></p><p class="code-label">Código para a bio</p><p id="bio-code" class="code-display"></p></div></section><section id="steps" class="steps"><p>Copie o código, adicione-o à bio pública do seu perfil Roblox e volte para confirmar. O código expira em 10 minutos.</p><div class="verify-row"><button class="button secondary" id="copy-button" type="button">Copiar código</button><button class="button" id="verify-bio-button" type="button">Verificar bio</button></div></section><p id="message" class="message" role="status" aria-live="polite"></p><div id="redirect-status" class="redirect-status" role="status" aria-live="polite"><span class="spinner" aria-hidden="true"></span><span>Redirecionando...</span></div><a class="back" href="/entrar-roblox"><span aria-hidden="true">←</span>Voltar</a></main>
<script>
const form=document.getElementById("username-form"),lookupButton=document.getElementById("lookup-button"),verifyButton=document.getElementById("verify-bio-button"),message=document.getElementById("message");let activeUserId=null,activeCode=null,activeUsername=null,activeAvatarUrl=null;function showMessage(text,type){message.textContent=text;message.className="message"+(type?" "+type:"")}form.addEventListener("submit",async event=>{event.preventDefault();lookupButton.disabled=true;lookupButton.textContent="Consultando...";showMessage("Consultando o perfil público da Roblox...");document.getElementById("steps").style.display="none";document.getElementById("profile-card").hidden=true;document.getElementById("redirect-status").classList.remove("visible");activeUserId=null;activeCode=null;try{const response=await fetch("/api/roblox/bio/iniciar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:document.getElementById("username").value})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Não foi possível consultar esse perfil.");activeUserId=String(result.userId);activeCode=result.code;activeUsername=result.username;activeAvatarUrl=result.avatarUrl;document.getElementById("profile-name").textContent="@"+result.username;document.getElementById("bio-code").textContent=result.code;document.getElementById("profile-card").hidden=false;document.getElementById("steps").style.display="block";const avatar=document.getElementById("avatar"),placeholder=document.getElementById("avatar-placeholder");avatar.onload=()=>{avatar.style.display="block";placeholder.style.display="none"};avatar.onerror=()=>{avatar.style.display="none";placeholder.style.display="block";placeholder.textContent="Avatar indisponível"};avatar.src=result.avatarUrl||"";showMessage("Perfil encontrado. Confira se este é o seu avatar.")}catch(error){showMessage(error.message,"error")}finally{lookupButton.disabled=false;lookupButton.innerHTML="<span aria-hidden='true'>⌕</span>Verificar perfil"}});document.getElementById("copy-button").addEventListener("click",async()=>{if(!activeCode)return;try{await navigator.clipboard.writeText(activeCode);showMessage("Código copiado. Cole-o na bio pública do perfil Roblox.")}catch(_error){showMessage("Não foi possível copiar automaticamente. Selecione e copie o código exibido.")}});verifyButton.addEventListener("click",async()=>{if(!activeUserId||!activeCode){showMessage("Verifique seu usuário Roblox primeiro.","error");return}verifyButton.disabled=true;verifyButton.textContent="Verificando...";try{const response=await fetch("/api/roblox/bio/verificar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:activeUserId,code:activeCode})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Não foi possível verificar a bio.");try{sessionStorage.setItem("ebVerifiedRoblox",JSON.stringify({userId:result.userId,username:result.username||activeUsername,avatarUrl:result.avatarUrl||activeAvatarUrl,isGroupMember:result.isGroupMember,roleName:result.roleName,rank:result.rank}))}catch(_error){}showMessage(result.message+" Conta: @"+result.username,"success");document.getElementById("steps").style.display="none";document.getElementById("redirect-status").classList.add("visible");verifyButton.textContent="Verificado";window.setTimeout(()=>window.location.assign("/inicio"),1400)}catch(error){showMessage(error.message,"error");verifyButton.disabled=false;verifyButton.textContent="Verificar bio"}});
</script></body></html>`);
});

app.listen(PORT, () => console.log(`Site disponível em http://localhost:${PORT}`));
if (process.env.DISCORD_TOKEN) {
  const bot = new Client({ intents: [GatewayIntentBits.Guilds] });
  bot.once(Events.ClientReady, (client) => console.log(`Bot conectado como ${client.user.tag}`));
  bot.login(process.env.DISCORD_TOKEN).catch((error) => { console.error("Não foi possível conectar o bot. Confira o token no .env."); console.error(error.message); });
} else {
  console.log("DISCORD_TOKEN não configurado; o site iniciará sem o bot.");
}
