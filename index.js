require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const { Client, Events, GatewayIntentBits } = require("discord.js");

const app = express();
const PORT = process.env.PORT || 3000;
const pendingBioCodes = new Map();
const ROBLOX_GROUP_ID = 149780285;
const ROBLOX_GROUP_URL = "https://www.roblox.com/pt/communities/149780285/EB-Ex-rcito-Brasileiro-do-soldado";

app.use(express.json({ limit: "10kb" }));

function createBioCode() {
  const words = ["lobo", "tigre", "falcao", "soldado", "escudo", "quartel", "patria", "capitao", "guerrilheiro", "fortaleza", "comando", "missao", "bravo", "vitoria", "sentinela", "batalhao", "patrono", "exercito", "altiva"];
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
  const data = await response.json();
  const user = data.data && data.data[0];
  if (!user) return null;

  const avatarEndpoint = new URL("https://thumbnails.roblox.com/v1/users/avatar");
  avatarEndpoint.searchParams.set("userIds", user.id);
  avatarEndpoint.searchParams.set("size", "150x150");
  avatarEndpoint.searchParams.set("format", "Png");
  avatarEndpoint.searchParams.set("isCircular", "false");
  const avatarResponse = await fetch(avatarEndpoint, { signal: AbortSignal.timeout(10000) });
  if (!avatarResponse.ok) throw new Error("A conta foi encontrada, mas não foi possível carregar o avatar.");
  const avatarData = await avatarResponse.json();
  return { ...user, avatarUrl: avatarData.data && avatarData.data[0] && avatarData.data[0].imageUrl };
}

async function getRobloxGroupRole(userId) {
  const response = await fetch(`https://groups.roblox.com/v2/users/${encodeURIComponent(userId)}/groups/roles`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Não foi possível consultar os grupos públicos deste perfil.");
  const result = await response.json();
  const membership = (result.data || []).find((entry) => Number(entry.group && entry.group.id) === ROBLOX_GROUP_ID);
  if (!membership || !membership.role) return { isMember: false, roleName: null, rank: "Não está no grupo" };

  const roleName = String(membership.role.name || "Membro");
  const bracketedRank = roleName.match(/\[([^\]]+)\]/);
  return {
    isMember: true,
    roleName,
    rank: bracketedRank ? bracketedRank[1].trim() : roleName,
  };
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
    pendingBioCodes.set(String(user.id), { code, username: user.name, avatarUrl: user.avatarUrl, expiresAt: Date.now() + 10 * 60 * 1000 });
    return res.json({ userId: user.id, username: user.name, displayName: user.displayName, avatarUrl: user.avatarUrl, code, expiresInMinutes: 10 });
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
    const profileResponse = await fetch(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`, { signal: AbortSignal.timeout(10000) });
    if (!profileResponse.ok) throw new Error("Não foi possível consultar a bio pública da conta. Tente novamente.");
    const profile = await profileResponse.json();
    if (typeof profile.description !== "string" || !profile.description.toLowerCase().includes(code)) {
      return res.status(400).json({ error: "Ainda não encontramos o código na bio pública. Coloque o código na bio da Roblox e tente novamente." });
    }

    let membership = { isMember: false, roleName: null, rank: "Não está no grupo" };
    try {
      membership = await getRobloxGroupRole(userId);
    } catch (groupError) {
      console.warn("Não foi possível consultar o cargo do grupo Roblox:", groupError.message);
      membership = { isMember: false, roleName: null, rank: "Cargo indisponível" };
    }
    pendingBioCodes.delete(userId);
    return res.json({
      success: true,
      userId,
      username: profile.name,
      avatarUrl: pending.avatarUrl,
      isGroupMember: membership.isMember,
      roleName: membership.roleName,
      rank: membership.rank,
      message: "Bio verificada com sucesso!",
    });
  } catch (error) {
    console.error("Falha ao verificar a bio pública da Roblox:", error.message);
    return res.status(502).json({ error: error.message || "Não foi possível verificar a bio agora." });
  }
});

function sendLandingPage(_req, res) {
  res.send(`
    <!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Exército Brasileiro</title>
    <style>
      *{box-sizing:border-box}body{margin:0;min-height:100vh;color:#eef5f0;background:radial-gradient(ellipse at center,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}header{min-height:76px;padding:0 7%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff18;background:#0b100ecc}.brand{color:#f3f7f4;font-size:19px;font-weight:800;letter-spacing:1px}.brand span{display:block;margin-top:4px;color:#a4b3aa;font-size:10px;letter-spacing:2px}nav a{margin-left:28px;color:#b7c5bc;font-size:12px;font-weight:bold;letter-spacing:1px;text-decoration:none}nav a:hover{color:#42f59b}main{min-height:calc(100vh - 76px);padding:32px 20px;display:flex;align-items:center;justify-content:center;text-align:center}.menu{width:min(100%,720px)}.eyebrow{margin-bottom:16px;color:#42f59b;font-size:12px;font-weight:bold;letter-spacing:4px}h1{margin:0;font-size:clamp(38px,8vw,76px);line-height:1;letter-spacing:2px}.subtitle{margin:22px auto 34px;color:#b7c5bc;font-size:17px;line-height:1.6}.buttons{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}.button{display:inline-block;min-width:220px;padding:17px 24px;border:1px solid #42f59b;border-radius:9px;color:#07140d;background:linear-gradient(180deg,#49f5a0,#17bd69);box-shadow:0 8px 24px #18d87535;font-size:16px;font-weight:800;text-decoration:none;cursor:pointer}.button.secondary{color:#eaf5ee;background:#ffffff0a;box-shadow:none}.button:hover{transform:translateY(-2px);filter:brightness(1.08)}#status{min-height:22px;margin-top:22px;color:#a9b8af;font-size:14px}footer{padding:16px;color:#77877d;font-size:11px;text-align:center}@media(max-width:600px){header{padding:16px 5%;align-items:flex-start;gap:14px;flex-direction:column}nav a{margin:0 16px 0 0}.button{width:min(100%,320px)}}
    </style></head><body><header><div class="brand">EB | EXÉRCITO BRASILEIRO<span>COMUNIDADE NO ROBLOX</span></div><nav><a href="/inicio">INÍCIO</a><a href="#acesso">ACESSO</a></nav></header><main><section class="menu" id="acesso"><div class="eyebrow">PORTAL OFICIAL</div><h1>EXÉRCITO<br>BRASILEIRO</h1><p class="subtitle">Acesse o portal da comunidade e acompanhe as atividades do grupo.</p><div class="buttons"><a class="button" href="/entrar-roblox">Entrar com Roblox</a><button class="button secondary" type="button" onclick="document.getElementById('status').textContent='A conexão de login ainda será configurada.'">Acessar Discord</button></div><p id="status" aria-live="polite"></p></section></main><footer>Portal da comunidade · Site em desenvolvimento</footer></body></html>
  `);
}

function sendDashboardPage(_req, res) {
  res.send(`
    <!doctype html>
    <html lang="pt-br">
      <head>
        <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Início | EB DELTANO</title>
        <style>
          *{box-sizing:border-box}body{margin:0;min-height:100vh;color:#edf5f0;background:#111412;font-family:Arial,Helvetica,sans-serif}.sidebar{position:fixed;inset:0 auto 0 0;z-index:2;width:276px;padding:20px 14px;overflow-y:auto;background:linear-gradient(180deg,#252b29,#151b18);border-right:1px solid #ffffff14}.side-header{display:flex;align-items:center;gap:12px;padding:2px 3px 17px;border-bottom:1px dashed #23c87588}.crest{width:48px;height:48px;display:grid;place-items:center;flex:0 0 48px;border-radius:15px;color:#35ed8c;background:linear-gradient(145deg,#343d39,#171d1a);box-shadow:0 4px 14px #0007;font-size:27px;font-weight:900}.side-title{flex:1;font-size:18px;font-weight:900;letter-spacing:.3px}.notice{width:38px;height:38px;display:grid;place-items:center;border:0;border-radius:10px;color:#e9f1ec;background:transparent}.notice svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}.account-card{margin-top:20px;padding:11px;border:1px solid #28cf7a8a;border-radius:18px;background:#121916}.account-row{display:flex;align-items:center;gap:10px;min-width:0}.account-avatar,.welcome-avatar{overflow:hidden;display:grid;place-items:center;border:2px solid #22d77a;background:#25302a;color:#43ee91;font-weight:900}.account-avatar{width:43px;height:43px;flex:0 0 43px;border-radius:12px}.account-avatar img,.welcome-avatar img{width:100%;height:100%;object-fit:cover;display:none}.account-meta{min-width:0}.account-name{max-width:176px;margin:0 0 3px;overflow:hidden;color:#f3f7f4;font-size:14px;font-weight:800;text-overflow:ellipsis;white-space:nowrap}.account-rank{margin:0;color:#aebbb2;font-size:12px}.side-nav{display:grid;gap:7px;margin-top:22px}.side-nav a{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;color:#bdc9c1;font-size:14px;font-weight:700;text-decoration:none}.side-nav a:hover,.side-nav a.active{color:#45ee98;background:#ffffff0c}.nav-icon{width:20px;text-align:center;font-size:18px}.main-area{min-height:100vh;margin-left:276px}.topbar{height:68px;display:flex;align-items:center;justify-content:flex-end;padding:0 34px;border-bottom:1px solid #ffffff12;background:#0b100ecc}.topbar a{color:#c5d0c9;font-size:12px;font-weight:800;letter-spacing:1px;text-decoration:none}.dashboard{width:min(100%,1120px);margin:0 auto;padding:30px 34px 60px}.page-title{display:flex;align-items:center;gap:14px;margin:0 0 28px;font-size:34px}.home-icon{width:52px;height:52px;display:grid;place-items:center;border:1px solid #75ffc0;border-radius:50%;color:#062214;background:linear-gradient(145deg,#55ffad,#0dc66b);box-shadow:0 0 18px #17d87866}.title-underline{width:56px;height:4px;margin-top:-20px;margin-bottom:28px;border-radius:8px;background:#19e77b;box-shadow:0 0 12px #17d878}.overview-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(240px,1fr);gap:22px;align-items:stretch}.welcome-card{display:flex;align-items:center;gap:14px;min-height:145px;padding:18px;border:1px solid #16864c88;border-radius:19px;background:linear-gradient(135deg,#14221b,#111714)}.welcome-avatar{width:56px;height:56px;flex:0 0 56px;border-radius:15px}.welcome-copy{min-width:0}.welcome-copy h2{margin:0 0 8px;font-size:21px}.welcome-copy p{margin:0;color:#98d9b5;font-size:14px;font-weight:700}.hierarchy-card{display:flex;flex-direction:column;justify-content:center;min-height:128px;padding:18px;border:1px solid #ffffff16;border-radius:19px;background:#101311;color:inherit;text-decoration:none}.hierarchy-card:hover{border-color:#24d77c}.hierarchy-icon{width:40px;height:40px;display:grid;place-items:center;margin-bottom:10px;border-radius:12px;color:#21ef8a;background:#123322;font-size:21px}.hierarchy-card strong{margin-bottom:6px}.hierarchy-card span:last-child{color:#a1ada5;font-size:13px}.info-panel{width:min(100%,600px);margin-top:20px;padding:16px 18px;border:1px solid #19db78;border-radius:22px;background:#202523;box-shadow:0 0 0 3px #14c76d44}.panel-heading{margin:0 0 5px;padding:5px 0 11px;border-bottom:1px solid #ffffff14;color:#e7eee9;font-size:14px}.panel-heading span{margin-right:8px;color:#29ed8b}.info-panel details{border-bottom:1px solid #ffffff16}.info-panel details:last-child{border-bottom:0}.info-panel summary{display:flex;align-items:center;gap:11px;padding:15px 2px;color:#d9e2dc;font-weight:800;cursor:pointer;list-style:none}.info-panel summary::-webkit-details-marker{display:none}.info-panel summary::after{content:'⌄';margin-left:auto;color:#c5d0c9}.info-panel details[open] summary::after{content:'⌃'}.detail-icon{color:#98a69d;font-size:17px}.info-panel details p{margin:0;padding:0 10px 16px 30px;color:#aebbb3;font-size:14px;line-height:1.6}.member-note{margin-top:14px;color:#87958c;font-size:12px;line-height:1.5}.member-note a{color:#54efa0}.notice[title]{cursor:default}
          @media(max-width:850px){.sidebar{position:relative;width:100%;padding:12px 14px;overflow:visible}.side-header{padding-bottom:10px}.crest{width:42px;height:42px;flex-basis:42px}.side-title{font-size:16px}.account-card{margin-top:12px}.side-nav{display:flex;overflow-x:auto;margin-top:10px}.side-nav a{flex:0 0 auto;padding:9px 10px}.main-area{margin-left:0}.topbar{height:48px;padding:0 18px}.dashboard{padding:24px 18px 45px}}
          @media(max-width:620px){.overview-grid{grid-template-columns:1fr;gap:14px}.dashboard{padding:22px 14px 36px}.page-title{font-size:29px}.welcome-card{min-height:120px}.hierarchy-card{min-height:112px}.info-panel{padding:13px;border-radius:18px}.welcome-copy h2{font-size:18px}}
        </style>
      </head>
      <body>
        <aside class="sidebar" aria-label="Menu lateral">
          <div class="side-header"><div class="crest" aria-hidden="true">⏫</div><div class="side-title">EB DELTANO</div><button class="notice" type="button" aria-label="Notificações" title="Notificações"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></button></div>
          <section class="account-card" aria-label="Conta verificada"><div class="account-row"><div class="account-avatar"><span id="avatar-fallback">EB</span><img id="sidebar-avatar" alt="Avatar Roblox"></div><div class="account-meta"><p class="account-name" id="sidebar-username">Visitante</p><p class="account-rank" id="sidebar-rank">Civil</p></div></div></section>
          <nav class="side-nav"><a class="active" href="/inicio"><span class="nav-icon">⌂</span>Início</a></nav>
        </aside>
        <div class="main-area">
          <header class="topbar"><a href="/">SAIR PARA O PORTAL</a></header>
          <main class="dashboard">
            <h1 class="page-title"><span class="home-icon" aria-hidden="true">⌂</span>Início</h1>
            <div class="title-underline" aria-hidden="true"></div>
            <section class="overview-grid" aria-label="Resumo da conta">
              <article class="welcome-card"><div class="welcome-avatar"><span id="welcome-avatar-fallback">EB</span><img id="welcome-avatar" alt=""></div><div class="welcome-copy"><h2 id="welcome-name">Olá, Visitante</h2><p id="welcome-rank">Civil</p></div></article>
              <a class="hierarchy-card" href="${ROBLOX_GROUP_URL}" target="_blank" rel="noopener noreferrer"><span class="hierarchy-icon" aria-hidden="true">♧</span><strong>Hierarquia</strong><span>Ver o grupo e suas patentes</span></a>
            </section>
            <section class="info-panel" aria-label="Sobre o painel">
              <h2 class="panel-heading"><span>ⓘ</span>Sobre o painel</h2>
              <details><summary><span class="detail-icon">♜</span>O que é o EB DELTANO</summary><p>O portal da comunidade EB DELTANO reúne informações úteis para os membros do grupo no Roblox.</p></details>
              <details><summary><span class="detail-icon">♢</span>Níveis de acesso</summary><p>Seu cargo é consultado na lista pública de membros do grupo Roblox. Se o nome do cargo contiver uma patente entre colchetes, exibimos somente o texto entre colchetes.</p></details>
              <details><summary><span class="detail-icon">▣</span>Como usar cada ferramenta</summary><p>Use o cartão Hierarquia para abrir a página oficial do grupo. Mantenha seu perfil Roblox público para que o portal consiga consultar seu cargo.</p></details>
              <p class="member-note">A consulta do grupo usa informações públicas da Roblox. <a href="${ROBLOX_GROUP_URL}" target="_blank" rel="noopener noreferrer">Abrir grupo oficial</a>.</p>
            </section>
          </main>
        </div>
        <script>
          try {
            const account = JSON.parse(sessionStorage.getItem("ebVerifiedRoblox") || "null");
            if (account && typeof account.username === "string") {
              const username = account.username;
              const rank = typeof account.rank === "string" && account.rank ? account.rank : (account.isGroupMember ? "Membro" : "Não está no grupo");
              document.getElementById("sidebar-username").textContent = "@" + username;
              document.getElementById("welcome-name").textContent = "Olá, " + username;
              document.getElementById("sidebar-rank").textContent = rank;
              document.getElementById("welcome-rank").textContent = rank;
              if (typeof account.avatarUrl === "string" && account.avatarUrl.startsWith("https://")) {
                const avatarTargets = [
                  [document.getElementById("sidebar-avatar"), document.getElementById("avatar-fallback")],
                  [document.getElementById("welcome-avatar"), document.getElementById("welcome-avatar-fallback")],
                ];
                for (const [image, fallback] of avatarTargets) {
                  image.onload = () => { image.style.display = "block"; fallback.style.display = "none"; };
                  image.src = account.avatarUrl;
                }
              }
            }
          } catch (_error) {
            sessionStorage.removeItem("ebVerifiedRoblox");
          }
        </script>
      </body>
    </html>
  `);
}

app.get("/", sendLandingPage);
app.get("/inicio", sendDashboardPage);

app.get("/entrar-roblox", (_req, res) => {
  res.send(`
    <!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Entrar com Roblox | Exército Brasileiro</title>
    <style>*{box-sizing:border-box}body{margin:0;min-height:100vh;color:#eef5f0;background:radial-gradient(ellipse at center,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}main{min-height:100vh;padding:32px 24px 96px;display:flex;align-items:center;justify-content:center}.content{width:min(100%,520px)}.eyebrow{margin-bottom:14px;color:#42f59b;font-size:12px;font-weight:bold;letter-spacing:4px}h1{margin:0 0 30px;font-size:clamp(32px,7vw,48px)}.options{display:flex;flex-direction:column;align-items:flex-start;gap:14px}.option{display:block;width:min(100%,360px);min-height:60px;padding:14px 22px;border:1px solid #42f59b;border-radius:13px;color:#07140d;background:linear-gradient(180deg,#49f5a0,#17bd69);font-size:17px;font-weight:800;text-align:left;text-decoration:none;cursor:pointer}.option.bio{color:#eef5f0;border-color:#3d9d70;background:#ffffff12}.hint{display:block;margin-top:5px;font-size:12px;font-weight:500;opacity:.8}.back{position:fixed;left:24px;bottom:24px;padding:11px 20px;border:1px solid #ffffff40;border-radius:24px;color:#eef5f0;background:#0b100ecc;font-weight:bold;text-decoration:none}</style></head><body><main><section class="content"><div class="eyebrow">PORTAL OFICIAL</div><h1>Entrar com Roblox</h1><div class="options"><button class="option" type="button" onclick="document.getElementById('status').textContent='A conexão de login ainda será configurada.'">↪ Entrar com Roblox</button><a class="option bio" href="/roblox-entrar/entrar-pela-bio">▣ Entrar pela bio<span class="hint">Verifique pelo perfil público</span></a></div><p id="status" aria-live="polite"></p></section></main><a class="back" href="/">‹ &nbsp; Voltar</a></body></html>
  `);
});

app.get("/roblox-entrar/entrar-pela-bio", (_req, res) => {
  res.send(`
    <!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Entrar pela bio | EB DELTANO</title>
    <style>
      *{box-sizing:border-box}body{margin:0;min-height:100vh;color:#eef5f0;background:radial-gradient(ellipse at center,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}main{width:100%;min-height:100vh;padding:42px clamp(20px,5vw,72px) 100px;display:flex;align-items:flex-start;justify-content:flex-start}.content{width:min(100%,760px);text-align:left}.eyebrow{margin-bottom:10px;color:#42f59b;font-size:12px;font-weight:bold;letter-spacing:4px}h1{margin:0 0 16px;font-size:clamp(32px,5vw,48px)}.intro{max-width:720px;margin:0 0 24px;color:#c1ccc5;font-size:16px;line-height:1.6}label{display:block;margin-bottom:9px;font-weight:700}.label-note{display:block;margin-top:5px;color:#a9b8af;font-size:13px;font-weight:400}.username-row{display:flex;flex-wrap:wrap;gap:10px;width:min(100%,600px)}input{flex:1 1 260px;min-width:0;padding:14px 16px;border:1px solid #52645a;border-radius:9px;outline:none;color:#eef5f0;background:#0b100ecc;font:inherit}input:focus{border-color:#42f59b}button{padding:13px 22px;border:1px solid #42f59b;border-radius:9px;color:#07140d;background:linear-gradient(180deg,#49f5a0,#17bd69);font-size:15px;font-weight:800;cursor:pointer}button:disabled{opacity:.6;cursor:wait}.profile-card{display:flex;align-items:center;gap:20px;width:min(100%,600px);min-height:164px;margin-top:24px;padding:12px;border:1px solid #ffffff20;border-radius:16px;background:#ffffff0a}.avatar-frame{flex:0 0 150px;width:150px;height:150px;display:grid;place-items:center;overflow:hidden;border:3px solid #17d878;border-radius:18px;background:#303633;color:#a9b8af;text-align:center;font-size:13px}.avatar-frame img{display:none;width:100%;height:100%;object-fit:cover}.profile-info{min-width:0;flex:1}.profile-label{margin:0 0 6px;color:#c5d0c9;font-size:14px;font-weight:700}.profile-name{margin:0 0 18px;overflow-wrap:anywhere;font-size:24px;font-weight:800}.code-label{margin:0 0 6px;color:#c5d0c9;font-size:14px;font-weight:700}.code-display{margin:0;color:#42f59b;font-size:18px;font-weight:800;letter-spacing:1px;overflow-wrap:anywhere}.steps{display:none;width:min(100%,600px);margin-top:20px;padding:16px;border-left:3px solid #42f59b;border-radius:6px;background:#ffffff0a}.steps p{margin:0 0 12px;color:#c1ccc5;line-height:1.55}.verify-row{display:flex;flex-wrap:wrap;gap:10px}.secondary{color:#eef5f0;border-color:#3d9d70;background:#ffffff12}.message{min-height:24px;margin-top:14px;color:#b7c5bc;line-height:1.5}.message.error{color:#ffaaa5}.message.success{color:#42f59b}.redirect-status{display:none;align-items:center;gap:10px;margin-top:14px;color:#42f59b;font-weight:700}.redirect-status.visible{display:flex}.spinner{width:18px;height:18px;border:2px solid #42f59b55;border-top-color:#42f59b;border-radius:50%;animation:spin .75s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.back{position:fixed;left:24px;bottom:24px;padding:11px 20px;border:1px solid #ffffff40;border-radius:24px;color:#eef5f0;background:#0b100ecc;font-weight:bold;text-decoration:none}@media(max-width:520px){main{padding:28px 18px 90px}.profile-card{align-items:flex-start;gap:12px}.avatar-frame{flex-basis:110px;width:110px;height:110px}.profile-name{font-size:19px}.code-display{font-size:15px}.back{left:16px;bottom:16px}}
    </style></head><body><main><section class="content"><div class="eyebrow">PORTAL OFICIAL QUARTEL GERAL</div><h1>Entra pela Bio</h1><p class="intro">Para conseguirmos verificar sua conta da Roblox pela bio, iremos lhe gerar um código para você colocar na bio e logo em seguida apertar no botão de “Verificar”.</p><form id="username-form"><label for="username">Informe seu usuário<span class="label-note">(Não funciona com nick de exibição)</span></label><div class="username-row"><input id="username" type="text" placeholder="@usuario" autocomplete="off" maxlength="21" required><button id="lookup-button" type="submit">Verificar</button></div></form><section id="profile-card" class="profile-card" aria-label="Perfil Roblox" hidden><div class="avatar-frame"><span id="avatar-placeholder">O avatar aparecerá aqui</span><img id="avatar" alt="Avatar da conta Roblox"></div><div class="profile-info"><p class="profile-label">Nick no Roblox</p><p id="profile-name" class="profile-name"></p><p class="code-label">Código da bio</p><p id="bio-code" class="code-display"></p></div></section><section id="steps" class="steps"><p>Adicione o código acima à bio pública do seu perfil Roblox. O código expira em 10 minutos. Nunca informe sua senha, cookie ou código de autenticação.</p><div class="verify-row"><button id="copy-button" class="secondary" type="button">Copiar código</button><button id="verify-bio-button" type="button">Verificar bio</button></div></section><p id="message" class="message" role="status" aria-live="polite"></p><div id="redirect-status" class="redirect-status" role="status"><span class="spinner"></span><span>Redirecionando...</span></div></section></main><a class="back" href="/entrar-roblox">‹ &nbsp; Voltar</a>
    <script>
      const form=document.getElementById("username-form"),lookupButton=document.getElementById("lookup-button"),verifyButton=document.getElementById("verify-bio-button"),message=document.getElementById("message");let activeUserId=null,activeCode=null,activeUsername=null,activeAvatarUrl=null;
      function showMessage(text,type){message.textContent=text;message.className="message"+(type?" "+type:"");}
      form.addEventListener("submit",async(event)=>{event.preventDefault();lookupButton.disabled=true;lookupButton.textContent="Consultando...";showMessage("Consultando usuário e avatar público da Roblox...");document.getElementById("steps").style.display="none";document.getElementById("profile-card").hidden=true;activeUserId=null;activeCode=null;try{const response=await fetch("/api/roblox/bio/iniciar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:document.getElementById("username").value})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Não foi possível verificar esse usuário.");activeUserId=String(result.userId);activeCode=result.code;activeUsername=result.username;activeAvatarUrl=result.avatarUrl;document.getElementById("profile-name").textContent="@"+result.username;document.getElementById("bio-code").textContent=result.code;document.getElementById("profile-card").hidden=false;document.getElementById("steps").style.display="block";const avatar=document.getElementById("avatar");avatar.onload=()=>{avatar.style.display="block";document.getElementById("avatar-placeholder").style.display="none"};avatar.onerror=()=>{avatar.style.display="none";document.getElementById("avatar-placeholder").style.display="block";document.getElementById("avatar-placeholder").textContent="Avatar indisponível"};avatar.src=result.avatarUrl||"";showMessage("Conta encontrada. Confira se este é o seu avatar antes de continuar.")}catch(error){showMessage(error.message,"error")}finally{lookupButton.disabled=false;lookupButton.textContent="Verificar"}});
      document.getElementById("copy-button").addEventListener("click",async()=>{if(!activeCode)return;try{await navigator.clipboard.writeText(activeCode);showMessage("Código copiado. Cole-o na bio pública do seu perfil Roblox.")}catch(_error){showMessage("Não foi possível copiar automaticamente. Selecione e copie o código exibido.")}});
      verifyButton.addEventListener("click",async()=>{if(!activeUserId||!activeCode){showMessage("Informe e verifique seu usuário Roblox primeiro.","error");return}verifyButton.disabled=true;verifyButton.textContent="Verificando...";try{const response=await fetch("/api/roblox/bio/verificar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:activeUserId,code:activeCode})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Não foi possível verificar a bio.");try{sessionStorage.setItem("ebVerifiedRoblox",JSON.stringify({userId:result.userId,username:result.username||activeUsername,avatarUrl:result.avatarUrl||activeAvatarUrl,isGroupMember:result.isGroupMember,roleName:result.roleName,rank:result.rank}))}catch(_error){}showMessage(result.message+" Conta: @"+result.username,"success");document.getElementById("steps").style.display="none";document.getElementById("redirect-status").classList.add("visible");verifyButton.textContent="Verificado";window.setTimeout(()=>window.location.assign("/inicio"),1500)}catch(error){showMessage(error.message,"error");verifyButton.disabled=false;verifyButton.textContent="Verificar bio"}});
    </script></body></html>
  `);
});

app.listen(PORT, () => console.log(`Site disponível em http://localhost:${PORT}`));

if (process.env.DISCORD_TOKEN) {
  const bot = new Client({ intents: [GatewayIntentBits.Guilds] });
  bot.once(Events.ClientReady, (client) => console.log(`Bot conectado como ${client.user.tag}`));
  bot.login(process.env.DISCORD_TOKEN).catch((error) => {
    console.error("Não foi possível conectar o bot. Confira o token no .env.");
    console.error(error.message);
  });
} else {
  console.log("DISCORD_TOKEN não configurado; o site iniciará sem o bot.");
}
