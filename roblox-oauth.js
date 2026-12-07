// Roblox OAuth 2.0 Authorization Code + PKCE sign-in.
// Configure ROBLOX_CLIENT_ID, ROBLOX_CLIENT_SECRET and ROBLOX_REDIRECT_URI
// in the deployment environment. Never expose the client secret to browsers.
const crypto = require("crypto");
const express = require("express");

const originalApplicationGet = express.application.get;
const originalSend = express.response.send;
const registeredApps = new WeakSet();
const pendingAuthorizations = new Map();
const GROUP_ID = 149780285;
const AUTH_COOKIE = "eb_roblox_oauth_state";
const AUTHORIZE_ENDPOINT = "https://apis.roblox.com/oauth/v1/authorize";
const TOKEN_ENDPOINT = "https://apis.roblox.com/oauth/v1/token";
const USERINFO_ENDPOINT = "https://apis.roblox.com/oauth/v1/userinfo";
const LOGIN_PATH = "/inicio";

function base64Url(buffer) {
  return buffer.toString("base64").replace(/=/g, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}

function safeJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => ({
    "<": "\\u003c", ">": "\\u003e", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029",
  })[character]);
}

function getCookie(req, name) {
  const cookies = String(req.headers.cookie || "").split(";");
  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === name) return decodeURIComponent(cookie.slice(separator + 1).trim());
  }
  return "";
}

function clearStateCookie(res, secure) {
  res.cookie(AUTH_COOKIE, "", { httpOnly: true, secure, sameSite: "lax", path: "/auth/roblox", maxAge: 0 });
}

function htmlPage(title, message) {
  return `<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101713"><title>${title} | Quartel Geral</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;color:#edf5f0;background:#101713;font:16px Arial,sans-serif}.card{width:min(560px,100%);padding:32px;border:1px solid #42f59b55;border-radius:20px;background:linear-gradient(135deg,#18251e,#111815);box-shadow:0 24px 80px #0006}h1{margin:0 0 12px;font-size:28px}p{color:#bdc9c1;line-height:1.7}.button{display:inline-block;margin-top:12px;padding:13px 18px;border-radius:11px;color:#07130c;background:#42f59b;font-weight:800;text-decoration:none}</style></head><body><main class="card"><h1>${title}</h1><p>${message}</p><a class="button" href="/entrar-roblox">Voltar ao login</a></main></body></html>`;
}

function getOAuthConfig() {
  const clientId = process.env.ROBLOX_CLIENT_ID;
  const clientSecret = process.env.ROBLOX_CLIENT_SECRET;
  const redirectUri = process.env.ROBLOX_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) return null;
  return { clientId, clientSecret, redirectUri };
}

async function getMembership(userId, username) {
  try {
    const response = await fetch(`https://groups.roblox.com/v2/users/${encodeURIComponent(userId)}/groups/roles`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Group lookup failed");
    const result = await response.json();
    const membership = (result.data || []).find((item) => Number(item.group && item.group.id) === GROUP_ID);
    if (!membership || !membership.role) return { isGroupMember: false, roleName: null, rank: `Não está no grupo · ${username}` };
    const roleName = String(membership.role.name || "Membro").trim();
    const bracketedRank = roleName.match(/\\[[^\\]]+\\]/);
    return { isGroupMember: true, roleName, rank: `${bracketedRank ? bracketedRank[0] : roleName} ${username}` };
  } catch (_error) {
    return { isGroupMember: false, roleName: null, rank: `Cargo indisponível · ${username}` };
  }
}

function registerOAuthRoutes(app) {
  if (registeredApps.has(app)) return;
  registeredApps.add(app);

  app.get("/auth/roblox/iniciar", (req, res) => {
    const config = getOAuthConfig();
    if (!config) return res.status(503).send(htmlPage("Login Roblox não configurado", "O login ainda precisa ser configurado pelo administrador do site. Nenhuma senha Roblox deve ser inserida neste site."));

    const state = base64Url(crypto.randomBytes(32));
    const verifier = base64Url(crypto.randomBytes(48));
    const challenge = base64Url(crypto.createHash("sha256").update(verifier).digest());
    const secure = req.secure || req.get("x-forwarded-proto") === "https";
    pendingAuthorizations.set(state, { verifier, expiresAt: Date.now() + 10 * 60 * 1000 });
    for (const [key, value] of pendingAuthorizations) if (value.expiresAt < Date.now()) pendingAuthorizations.delete(key);
    res.cookie(AUTH_COOKIE, state, { httpOnly: true, secure, sameSite: "lax", path: "/auth/roblox", maxAge: 10 * 60 * 1000 });

    const authorize = new URL(AUTHORIZE_ENDPOINT);
    authorize.searchParams.set("client_id", config.clientId);
    authorize.searchParams.set("redirect_uri", config.redirectUri);
    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("scope", "openid profile");
    authorize.searchParams.set("state", state);
    authorize.searchParams.set("code_challenge", challenge);
    authorize.searchParams.set("code_challenge_method", "S256");
    return res.redirect(authorize.toString());
  });

  app.get("/auth/roblox/callback", async (req, res) => {
    const secure = req.secure || req.get("x-forwarded-proto") === "https";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const cookieState = getCookie(req, AUTH_COOKIE);
    const pending = pendingAuthorizations.get(state);
    clearStateCookie(res, secure);
    if (!state || !cookieState || cookieState !== state || !pending || pending.expiresAt < Date.now()) {
      pendingAuthorizations.delete(state);
      return res.status(400).send(htmlPage("Não foi possível confirmar o login", "A solicitação expirou ou não corresponde a esta sessão. Volte ao portal e tente entrar novamente."));
    }
    pendingAuthorizations.delete(state);
    if (req.query.error) return res.status(401).send(htmlPage("Login cancelado", "A autorização Roblox foi cancelada. Você pode tentar novamente pelo portal."));
    const code = typeof req.query.code === "string" ? req.query.code : "";
    if (!code) return res.status(400).send(htmlPage("Resposta inválida", "A Roblox não retornou o código de autorização. Tente novamente."));
    const config = getOAuthConfig();
    if (!config) return res.status(503).send(htmlPage("Login Roblox não configurado", "A configuração do login não está disponível no servidor."));

    try {
      const tokenBody = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: config.redirectUri,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code_verifier: pending.verifier,
      });
      const tokenResponse = await fetch(TOKEN_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: tokenBody,
        signal: AbortSignal.timeout(15000),
      });
      const token = await tokenResponse.json();
      if (!tokenResponse.ok || typeof token.access_token !== "string") throw new Error("Não foi possível trocar o código de autorização.");

      const userResponse = await fetch(USERINFO_ENDPOINT, {
        headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });
      const userInfo = await userResponse.json();
      if (!userResponse.ok || !/^\\d+$/.test(String(userInfo.sub || ""))) throw new Error("Não foi possível identificar a conta Roblox autorizada.");

      const userId = String(userInfo.sub);
      let username = String(userInfo.preferred_username || userInfo.nickname || userInfo.name || userId);
      let displayName = String(userInfo.name || username);
      let avatarUrl = typeof userInfo.picture === "string" ? userInfo.picture : "";
      try {
        const profileResponse = await fetch(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`, { signal: AbortSignal.timeout(10000) });
        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          username = String(profile.name || username);
          displayName = String(profile.displayName || displayName);
        }
        if (!avatarUrl) {
          const thumbnailUrl = new URL("https://thumbnails.roblox.com/v1/users/avatar");
          thumbnailUrl.searchParams.set("userIds", userId);
          thumbnailUrl.searchParams.set("size", "150x150");
          thumbnailUrl.searchParams.set("format", "Png");
          thumbnailUrl.searchParams.set("isCircular", "false");
          const avatarResponse = await fetch(thumbnailUrl, { signal: AbortSignal.timeout(10000) });
          if (avatarResponse.ok) { const image = await avatarResponse.json(); avatarUrl = String(image.data && image.data[0] && image.data[0].imageUrl || ""); }
        }
      } catch (_profileError) {
        // Identity was verified by OAuth; profile imagery is optional.
      }
      const membership = await getMembership(userId, username);
      const account = { userId, username, displayName, avatarUrl, ...membership, verifiedWith: "roblox-oauth" };
      res.set("Cache-Control", "no-store");
      return res.status(200).send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Login confirmado</title></head><body><p>Login confirmado. Redirecionando…</p><script>try{sessionStorage.setItem("ebVerifiedRoblox",${safeJson(safeJson(account))});location.replace(${safeJson(LOGIN_PATH)})}catch(e){location.replace("/entrar-roblox")}</script></body></html>`);
    } catch (error) {
      console.error("Falha no login OAuth Roblox:", error.message);
      return res.status(502).send(htmlPage("Falha no login Roblox", "Não foi possível concluir a autorização. Tente novamente; não informe sua senha Roblox neste site."));
    }
  });
}

express.application.get = function getWithRobloxOAuth(path, ...handlers) {
  if (path === "/entrar-roblox" && this && typeof this === "object") registerOAuthRoutes(this);
  return originalApplicationGet.call(this, path, ...handlers);
};

express.response.send = function injectOAuthLogin(body) {
  if (this.req && this.req.path === "/entrar-roblox" && typeof body === "string" && body.includes("</body>")) {
    const bridge = `<script id="roblox-oauth-login-bridge">(()=>{for(const element of document.querySelectorAll('a,button')){if(!/entrar com roblox|login oficial da roblox/i.test(element.innerText||element.textContent||''))continue;if(element.tagName==='A'){element.href='/auth/roblox/iniciar';element.removeAttribute('target')}else{element.addEventListener('click',event=>{event.preventDefault();location.href='/auth/roblox/iniciar'},true)}}})();</script>`;
    body = body.replace("</body>", `${bridge}</body>`);
  }
  return originalSend.call(this, body);
};
