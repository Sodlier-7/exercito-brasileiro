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

function dashboardPage(req, content, title) {
  resSend(req, content, title);
}
function resSend(req, content, title) {
  req.res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Quartel Geral</title><style>${dashboardCss}</style></head><body><aside class="sidebar"><div class="side-header"><div class="side-title">Quartel Geral</div></div><section class="account-card"><div class="account-row"><div class="account-avatar"><span id="fallback">?</span><img id="sidebar-avatar" alt=""></div><div><p id="sidebar-name" class="account-name">Verificando...</p><p id="sidebar-rank" class="account-rank">Carregando cargo</p></div></div></section><nav class="side-nav"><a href="/inicio" class="${title === "Início" ? "active" : ""}">⌂ &nbsp; Início</a><a href="/hierarquia" class="${title === "Hierarquia" ? "active" : ""}">♧ &nbsp; Hierarquia</a></nav></aside><div class="main-area"><header class="topbar"><a href="/">SAIR PARA O PORTAL</a></header><main class="dashboard">${content}</main></div><script>
(()=>{let account;try{account=JSON.parse(sessionStorage.getItem("ebVerifiedRoblox")||"null")}catch(_e){}if(!account||typeof account.username!=="string"){location.replace("/entrar-roblox?retorno="+encodeURIComponent(location.pathname));return}const rank=account.rank||"Cargo indisponível";document.getElementById("sidebar-name").textContent=account.username;document.getElementById("sidebar-rank").textContent=rank;const img=document.getElementById("sidebar-avatar");if(account.avatarUrl&&account.avatarUrl.startsWith("https://")){img.onload=()=>{img.style.display="block";document.getElementById("fallback").style.display="none"};img.src=account.avatarUrl}const welcome=document.getElementById("welcome-name"),welcomeRank=document.getElementById("welcome-rank"),welcomeAvatar=document.getElementById("welcome-avatar");if(welcome)welcome.textContent="Olá, "+account.username;if(welcomeRank)welcomeRank.textContent=rank;if(welcomeAvatar&&account.avatarUrl){welcomeAvatar.onload=()=>{welcomeAvatar.style.display="block";document.getElementById("welcome-fallback").style.display="none"};welcomeAvatar.src=account.avatarUrl}if(document.getElementById("roles"))loadRoles()})();
async function loadRoles(){const list=document.getElementById("roles");try{const response=await fetch("/api/roblox/hierarquia");const data=await response.json();if(!response.ok)throw Error(data.error);list.replaceChildren();for(const role of data.roles){const row=document.createElement("article");row.className="role";const name=document.createElement("span");name.className="role-name";name.textContent=role.name+" · ordem "+role.rank;const count=document.createElement("span");count.className="role-count";count.textContent=Number(role.memberCount).toLocaleString("pt-BR")+" membros";row.append(name,count);list.append(row)}if(!data.roles.length)list.textContent="Nenhum cargo público encontrado."}catch(error){list.textContent=error.message;list.className="roles error"}}
</script></body></html>`);
}

app.get("/inicio", (req, res) => {
  req.res = res;
  dashboardPage(req, `<h1 class="page-title"><span class="home-icon">⌂</span>Início</h1><div class="underline"></div><section class="grid"><article class="welcome"><div class="welcome-avatar"><span id="welcome-fallback">?</span><img id="welcome-avatar" alt=""></div><div><h2 id="welcome-name">Carregando...</h2><p id="welcome-rank">Consultando grupo...</p></div></article><a class="hierarchy-card" href="/hierarquia"><strong>Hierarquia</strong><span>Ver cargos e quantidades de membros</span></a></section>`, "Início");
});

app.get("/hierarquia", (req, res) => {
  req.res = res;
  dashboardPage(req, `<h1 class="page-title"><span class="home-icon">♧</span>Hierarquia</h1><div class="underline"></div><h2>Cargos do grupo</h2><p class="muted">Cargos em ordem crescente e quantidade de membros em cada um.</p><section id="roles" class="roles"><p class="muted">Carregando cargos...</p></section><p class="muted">A lista mostra cargos e totais públicos, sem expor nomes individuais. <a href="${ROBLOX_GROUP_URL}" target="_blank" rel="noopener noreferrer">Abrir grupo oficial</a>.</p>`, "Hierarquia");
});

app.get("/entrar-roblox", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Entrar com Roblox</title><style>body{margin:0;padding:40px;color:#eef5f0;background:#101a16;font-family:Arial,sans-serif}.content{max-width:520px;margin:auto}a,button{display:block;margin:14px 0;padding:15px;border:1px solid #42f59b;border-radius:10px;color:#07140d;background:#31d987;font-weight:bold;text-decoration:none}a.bio{color:#eef5f0;background:#ffffff12}</style></head><body><main class="content"><h1>Entrar com Roblox</h1><p>Escolha uma forma de verificar sua conta.</p><button type="button" onclick="document.getElementById('status').textContent='O login Roblox ainda não está configurado.'">Entrar com Roblox</button><a class="bio" href="/roblox-entrar/entrar-pela-bio">Entrar pela bio</a><p id="status"></p><a href="/">Voltar</a></main></body></html>`);
});

app.get("/roblox-entrar/entrar-pela-bio", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Entrar pela bio | Quartel Geral</title><style>*{box-sizing:border-box}body{margin:0;padding:36px;color:#eef5f0;background:#101a16;font-family:Arial,sans-serif}.content{width:min(100%,700px)}.eyebrow{color:#42f59b;letter-spacing:3px;font-size:12px;font-weight:bold}h1{font-size:44px}.intro{line-height:1.6;color:#c1ccc5}label{display:block;margin:20px 0 8px;font-weight:bold}.hint{display:block;color:#a9b8af;font-weight:normal;font-size:13px}input{width:min(100%,450px);padding:14px;border:1px solid #52645a;border-radius:9px;color:#fff;background:#0b100e;font-size:16px}button{padding:14px 20px;border:1px solid #42f59b;border-radius:9px;color:#07140d;background:#31d987;font-weight:bold;cursor:pointer}.row{display:flex;flex-wrap:wrap;gap:10px}.profile{display:flex;gap:18px;align-items:center;width:min(100%,600px);margin-top:22px;padding:12px;border:1px solid #ffffff25;border-radius:16px}.profile img{width:140px;height:140px;object-fit:cover;border:3px solid #17d878;border-radius:16px}.code{color:#42f59b;font-weight:bold;font-size:19px}.steps{display:none;margin-top:18px;padding:16px;background:#ffffff0a}.message{min-height:24px;color:#b7c5bc}.error{color:#ffaaa5}.success{color:#42f59b}.redirect{display:none;color:#42f59b}.redirect.visible{display:block}@keyframes spin{to{transform:rotate(360deg)}}.spinner{display:inline-block;width:16px;height:16px;border:2px solid #42f59b55;border-top-color:#42f59b;border-radius:50%;vertical-align:middle;animation:spin .7s linear infinite}</style></head><body><main class="content"><div class="eyebrow">PORTAL OFICIAL QUARTEL GERAL</div><h1>Entra pela Bio</h1><p class="intro">Informe seu usuário Roblox, confira seu avatar e adicione o código temporário à bio pública para verificar a conta.</p><form id="form"><label for="username">Informe seu usuário<span class="hint">(Não funciona com nick de exibição)</span></label><div class="row"><input id="username" placeholder="@usuario" maxlength="21" required><button id="lookup" type="submit">Verificar</button></div></form><section class="profile" id="profile" hidden><img id="avatar" alt="Avatar Roblox"><div><strong>Nick no Roblox</strong><p id="profile-name"></p><strong>Código da bio</strong><p class="code" id="code"></p></div></section><section id="steps" class="steps"><p>Coloque o código na bio pública da Roblox. Ele expira em 10 minutos. Nunca informe senha, cookie ou código 2FA.</p><button id="copy" type="button">Copiar código</button> <button id="verify" type="button">Verificar bio</button></section><p id="message" class="message" aria-live="polite"></p><p id="redirect" class="redirect"><span class="spinner"></span> Redirecionando...</p><a href="/entrar-roblox" style="color:#eef5f0">Voltar</a></main><script>
const form=document.getElementById("form"),message=document.getElementById("message");let userId=null,code=null,username=null,avatarUrl=null;function say(text,type){message.textContent=text;message.className="message"+(type?" "+type:"")}form.addEventListener("submit",async e=>{e.preventDefault();const button=document.getElementById("lookup");button.disabled=true;button.textContent="Consultando...";try{const response=await fetch("/api/roblox/bio/iniciar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:document.getElementById("username").value})});const data=await response.json();if(!response.ok)throw Error(data.error);userId=String(data.userId);code=data.code;username=data.username;avatarUrl=data.avatarUrl;document.getElementById("profile-name").textContent="@"+username;document.getElementById("code").textContent=code;document.getElementById("avatar").src=avatarUrl||"";document.getElementById("profile").hidden=false;document.getElementById("steps").style.display="block";say("Conta encontrada. Confira se este é seu avatar.")}catch(error){say(error.message||"Falha na consulta","error")}finally{button.disabled=false;button.textContent="Verificar"}});document.getElementById("copy").onclick=async()=>{if(code)try{await navigator.clipboard.writeText(code);say("Código copiado.")}catch(_e){say("Selecione e copie o código exibido.")}};document.getElementById("verify").onclick=async()=>{const button=document.getElementById("verify");button.disabled=true;button.textContent="Verificando...";try{const response=await fetch("/api/roblox/bio/verificar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId,code})});const data=await response.json();if(!response.ok)throw Error(data.error);try{sessionStorage.setItem("ebVerifiedRoblox",JSON.stringify({userId:data.userId,username:data.username||username,avatarUrl:data.avatarUrl||avatarUrl,isGroupMember:data.isGroupMember,roleName:data.roleName,rank:data.rank}))}catch(_e){}say(data.message+" Conta: @"+data.username,"success");document.getElementById("steps").style.display="none";document.getElementById("redirect").classList.add("visible");setTimeout(()=>location.assign("/inicio"),1200)}catch(error){say(error.message||"Falha ao verificar","error");button.disabled=false;button.textContent="Verificar bio"}};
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
