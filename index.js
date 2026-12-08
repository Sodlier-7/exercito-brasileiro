require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const express = require("express");
const { Client, Events, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, WebhookClient, PermissionsBitField, StringSelectMenuBuilder, ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const { Pool } = require("pg");

const app = express();
const militaryThemeStyles = `<style id="eb-military-theme">
:root{color-scheme:dark;--eb-bg:#101510;--eb-panel:#171f18;--eb-panel-2:#1d281e;--eb-line:#344235;--eb-olive:#a3b18a;--eb-olive-2:#c1cba8;--eb-gold:#c7a86a;--eb-text:#edf0e7;--eb-muted:#a6b09f;--eb-danger:#c77b70}
*{scrollbar-color:#52624a #111711;scrollbar-width:thin}
body{background-color:var(--eb-bg)!important;background-image:radial-gradient(ellipse at 78% 0%,#39452a38,transparent 34%),linear-gradient(135deg,#111711,#0d120e 62%,#141b13)!important;color:var(--eb-text)!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important}
a{transition:color .18s,border-color .18s,background .18s}
button,input,select,textarea{font:inherit}
button{transition:transform .16s,filter .16s,border-color .16s,background .16s}
button:hover:not(:disabled){filter:brightness(1.08)}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--eb-gold)!important;outline-offset:3px}
::selection{background:#a3b18a55;color:#fff}
.eb-public-nav{position:relative;z-index:2;min-height:72px;border-bottom:1px solid #a3b18a28!important;background:#111811ed!important;backdrop-filter:blur(16px)}
.eb-public-nav .eb-brand{display:flex;align-items:center;gap:12px;color:#f0f1e8!important;letter-spacing:1.4px!important}
.eb-public-nav .eb-brand:before{content:"EB";display:grid;place-items:center;width:38px;height:38px;border:1px solid #c7a86a88;border-radius:10px;color:var(--eb-gold);background:linear-gradient(145deg,#34412d,#1a241b);font-size:13px;font-weight:950;letter-spacing:0}
.eb-public-nav nav a{padding:8px 2px;color:#c2c9b9!important;font-size:11px!important;letter-spacing:.65px;text-transform:uppercase}
.eb-public-nav nav a:hover{color:var(--eb-gold)!important}
.eb-public-footer{border-top:1px solid #a3b18a1c;background:#0d130e;color:#899482!important}
.eb-public-footer a{color:var(--eb-olive-2)!important}
body:has(.sidebar){background-image:radial-gradient(ellipse at 80% 0%,#35442b25,transparent 38%),linear-gradient(145deg,#111711,#0d120e 70%)!important}
.sidebar{width:278px!important;padding:22px 15px!important;background:linear-gradient(180deg,#1b251b 0%,#121a13 55%,#101610 100%)!important;border-right:1px solid #a3b18a2a!important;box-shadow:12px 0 38px #0002}
.side-header{align-items:center!important;gap:12px;min-height:58px!important;padding:2px 6px 18px!important;border-bottom:1px solid #c7a86a55!important}
.side-header:before{content:"EB";display:grid;place-items:center;width:42px;height:42px;flex:0 0 42px;border:1px solid #c7a86a99;border-radius:12px;color:var(--eb-gold);background:linear-gradient(145deg,#34412d,#1a241b);font-size:15px;font-weight:950;letter-spacing:1px}
.side-title{color:#f0f1e8;font-size:16px!important;font-weight:900;letter-spacing:1px!important}
.account-card{margin-top:18px!important;border:1px solid #a3b18a3d!important;border-radius:14px!important;background:linear-gradient(145deg,#222e21,#171f18)!important;box-shadow:inset 0 1px #ffffff08}
.account-avatar,.welcome-avatar{border:1px solid var(--eb-gold)!important;background:#293629!important;color:var(--eb-olive-2)!important}
.account-avatar{border-radius:11px!important}
.account-name{color:#f1f2e9}
.account-rank{color:#b8c1ad!important}
.side-nav{gap:6px!important;margin-top:20px!important}
.side-nav a{display:flex;align-items:center;min-height:42px;padding:11px 13px!important;border:1px solid transparent;border-radius:9px!important;color:#c0c9b9!important;font-size:12px!important;letter-spacing:.2px}
.side-nav a:hover{border-color:#a3b18a28!important;color:#e8ebdd!important;background:#a3b18a0d!important}
.side-nav a.active{border-color:#c7a86a35!important;border-left:3px solid var(--eb-gold)!important;color:#f0e5c9!important;background:linear-gradient(90deg,#c7a86a18,#a3b18a08)!important}
.main-area{margin-left:278px!important}
.topbar{height:70px!important;border-bottom:1px solid #a3b18a20!important;background:#101710b8;backdrop-filter:blur(12px)}
.topbar a{padding:9px 12px;border:1px solid #a3b18a38;border-radius:8px;color:#c6cbb9!important;font-size:10px!important;letter-spacing:.8px}
.topbar a:hover{border-color:#c7a86a;color:var(--eb-gold)!important}
.dashboard{max-width:1240px!important;padding:34px clamp(20px,3vw,42px) 64px!important}
.page-title{color:#f1f2e9;font-size:clamp(27px,3vw,35px)!important;font-weight:850;letter-spacing:.2px}
.home-icon{width:46px!important;height:46px!important;border:1px solid #c7a86a88!important;border-radius:12px!important;color:var(--eb-gold)!important;background:linear-gradient(145deg,#34412d,#1b251b)!important}
.underline{width:68px!important;height:3px!important;margin-top:-17px!important;margin-bottom:27px!important;background:linear-gradient(90deg,var(--eb-gold),#a3b18a)!important}
.welcome,.hierarchy-card,.hierarchy-hero,.channel-page,.rules-document-shell,.deliver-list,.rm-header,.rm-toolbar,.rm-create,.rm-role-card{border:1px solid #a3b18a35!important;border-radius:15px!important;background:linear-gradient(145deg,#1b251c,#141b15)!important;box-shadow:0 16px 38px #0002}
.welcome{gap:17px!important}
.welcome h2,.hierarchy-hero h2{color:#f0f1e8}
.welcome p,.hierarchy-hero p{color:#b6c1aa!important}
.hierarchy-hero{padding:24px!important}
.your-rank{border:1px solid #c7a86a66!important;border-radius:9px!important;color:#e2c995!important;background:#c7a86a10!important}
.hierarchy-section{padding-left:18px}
.hierarchy-section:before{width:3px!important;background:linear-gradient(180deg,var(--eb-gold),var(--eb-olive))!important}
.section-title{color:#e6e9dc}
.rank-card{border:1px solid #a3b18a2b!important;border-radius:11px!important;background:#1a231b!important;transition:transform .16s,border-color .16s}
.rank-card:hover{transform:translateY(-2px);border-color:#c7a86a88!important}
.rank-number{color:var(--eb-gold)!important}
.rank-name{color:#edf0e7!important}
.rank-count{color:#aab49e!important}
.home-shortcut,.home-legal-card{border:1px solid #a3b18a30!important;border-radius:12px!important;background:linear-gradient(145deg,#1b251c,#141b15)!important;transition:transform .16s,border-color .16s}
.home-shortcut:hover,.home-legal-card:hover{transform:translateY(-2px);border-color:#c7a86a88!important}
.home-shortcut strong,.home-legal-card strong{color:#e9ecdf}
.home-shortcut small,.home-legal-card small{color:#aab49e!important}
.channel-page{max-width:1040px!important;padding:clamp(20px,3vw,32px)!important}
.channel-eyebrow,.rm-eyebrow{color:var(--eb-gold)!important;letter-spacing:1.8px!important}
.channel-page h2{color:#f1f2e9!important}
.channel-page-intro,.channel-info-card span{color:#b6c0ae!important}
.channel-info-card{border:1px solid #a3b18a2b!important;border-radius:11px!important;background:#ffffff05!important}
.channel-info-card:hover{border-color:#c7a86a66!important}
.channel-action{border:1px solid #c7a86a!important;border-radius:9px!important;color:#171a13!important;background:linear-gradient(135deg,#d7bd83,#b99a5e)!important;box-shadow:0 8px 20px #0002!important}
.channel-action.secondary{border-color:#a3b18a55!important;color:#e1e6d8!important;background:#a3b18a0d!important}
.channel-link.active{border-color:#c7a86a30!important;color:#f0e4c6!important;background:linear-gradient(90deg,#c7a86a17,#a3b18a08)!important;box-shadow:inset 2px 0 var(--eb-gold)!important}
.category-toggle:hover,.channel-link:hover{color:#e8d4a6!important}
.deliver-list{border-color:#a3b18a30!important}
.deliver-row{border:1px solid #a3b18a25!important;border-radius:11px!important;background:#ffffff04!important}
.deliver-field label{color:#c1c9b7!important}
.deliver-input,.deliver-select,.deliver-field input,.deliver-field select,.rm-toolbar select,.rm-fields input:not([type=color]),.rm-role-fields input:not([type=color]),input,select,textarea{border:1px solid #465542!important;border-radius:9px!important;color:#edf0e7!important;background:#101710!important}
.deliver-input:focus,.deliver-select:focus,.rm-toolbar select:focus,input:focus,select:focus,textarea:focus{border-color:var(--eb-gold)!important;box-shadow:0 0 0 3px #c7a86a20!important}
input::placeholder,textarea::placeholder{color:#7f8b79!important}
.rm-header{padding:24px!important}
.rm-header h1,.rm-section-heading h2{color:#edf0e7!important}
.rm-header p,.rm-section-heading p{color:#aab49e!important}
.rm-lock,.rm-count{border:1px solid #c7a86a55!important;border-radius:20px!important;color:#e0c58d!important;background:#c7a86a10!important}
.rm-toolbar{padding:16px!important;background:#141c15!important}
.rm-status{border:1px solid #a3b18a30!important;border-radius:9px!important;color:#c4cbb9!important;background:#101710!important}
.rm-status[data-state=ok]{border-color:#8da47788!important;color:#c2d0aa!important}
.rm-status[data-state=error]{border-color:#c77b7088!important;color:#e6aaa0!important}
.rm-create,.rm-role-card{padding:20px!important;border-color:#a3b18a30!important;background:linear-gradient(145deg,#1b251c,#141b15)!important}
.rm-plus{border-color:#c7a86a66!important;color:var(--eb-gold)!important}
.rm-permissions{border-color:#a3b18a25!important}
.rm-permissions summary{color:#d5c18e!important}
.rm-permission-grid label{border-color:#a3b18a25!important;color:#c7cebd!important}
.rm-permission-grid input{accent-color:#a3b18a}
.rm-button{border-radius:8px!important}
.rm-primary{border-color:#c7a86a!important;color:#191b14!important;background:linear-gradient(135deg,#d7bd83,#b99a5e)!important}
.rm-secondary{border-color:#a3b18a55!important;color:#dce4cf!important;background:#a3b18a0d!important}
.rm-danger{border-color:#c77b7066!important;color:#e8aaa0!important;background:#c77b7010!important}
.rm-role-card{border-left:3px solid var(--eb-gold)!important}
.rm-role-id{color:#8e9a83!important}
.auth-card,.shell{border:1px solid #a3b18a45!important;border-radius:18px!important;background:linear-gradient(145deg,#1c281d,#121912)!important;box-shadow:0 24px 75px #0007!important}
.auth-card h1,.shell h1{color:#f0f1e8!important}
.brand-mark{border-color:#c7a86a88!important;border-radius:11px!important;color:var(--eb-gold)!important;background:#c7a86a10!important}
.eyebrow,.brand-caption{color:var(--eb-gold)!important}
.button,.option.primary,.channel-action:not(.secondary){border-color:#c7a86a!important;color:#1b1d15!important;background:linear-gradient(135deg,#d7bd83,#b99a5e)!important;box-shadow:0 8px 22px #0003!important}
.button.secondary,.option:not(.primary){border-color:#a3b18a45!important;color:#e5e9dc!important;background:#a3b18a0b!important;box-shadow:none!important}
.option:hover,.button.secondary:hover{border-color:#c7a86a88!important}
.profile-card,.steps,.box{border-color:#a3b18a35!important;background:#ffffff06!important}
.code-display,.message.success{color:#c4d19f!important}
.back,.legal-back{color:#c0c9b6!important}
.shell h2{color:#e4d1a5!important}
.shell p,.shell li{color:#c0c8b8!important}
.mobile-menu-toggle{border:1px solid #a3b18a55!important;border-radius:8px!important;color:#e7e9dd!important;background:#1b251c!important}
.sidebar-backdrop{background:#050805b8!important;backdrop-filter:blur(3px)}
@media(max-width:760px){
 .sidebar{width:min(300px,86vw)!important;box-shadow:18px 0 50px #0008}
 .main-area{margin-left:0!important}
 .topbar{height:62px!important;justify-content:space-between!important;padding:0 16px!important}
 .dashboard{padding:24px 16px 48px!important}
 .page-title{gap:11px!important;margin-bottom:24px!important}
 .hierarchy-hero{align-items:flex-start!important;flex-direction:column!important}
 .your-rank{max-width:100%}
 .rm-header{align-items:flex-start!important;flex-direction:column!important}
 .rm-role-fields{grid-template-columns:minmax(0,1fr) 90px!important}
}
@media(max-width:480px){
 .eb-public-nav{padding:13px 16px!important}
 .eb-public-nav nav{gap:9px 13px!important}
 .eb-public-nav nav a{font-size:10px!important}
 .channel-page{padding:18px!important}
 .rm-fields,.rm-role-fields{grid-template-columns:minmax(0,1fr) 82px!important}
 .rm-role-fields label:first-child{grid-column:1/-1}
}

body:has(.menu)>header{position:relative;z-index:2;min-height:76px;padding:12px max(5%,calc((100% - 1120px)/2));border-bottom:1px solid #a3b18a2a!important;background:#111811ed!important;backdrop-filter:blur(16px)}
body:has(.menu)>header .brand{color:#f0f1e8!important;letter-spacing:1.2px}
body:has(.menu)>header .brand:before{content:"EB";display:grid;place-items:center;width:38px;height:38px;margin-right:12px;border:1px solid #c7a86a88;border-radius:10px;color:var(--eb-gold);background:linear-gradient(145deg,#34412d,#1a241b);font-size:13px;font-weight:950}
body:has(.menu)>header nav a{color:#c2c9b9!important;font-size:11px!important;letter-spacing:.7px}
body:has(.menu)>header nav a:hover{color:var(--eb-gold)!important}
body:has(.menu) main{padding:clamp(24px,6vw,70px) 20px!important}
.menu{position:relative;width:min(100%,850px)!important;padding:clamp(30px,6vw,64px)!important;overflow:hidden;border:1px solid #a3b18a3b;border-radius:20px;background:radial-gradient(ellipse at 100% 0%,#c7a86a12,transparent 42%),linear-gradient(145deg,#1c281d,#111811)!important;box-shadow:0 28px 90px #0007}
.menu:before{content:"";position:absolute;top:0;left:0;width:100%;height:3px;background:linear-gradient(90deg,transparent,var(--eb-gold),var(--eb-olive),transparent)}
.menu .eyebrow{color:var(--eb-gold)!important;letter-spacing:3px!important}
.menu h1{color:#f1f2e9!important;font-weight:950;letter-spacing:2.5px!important;text-shadow:0 8px 35px #0008}
.menu .subtitle{max-width:620px;color:#b8c1ae!important;line-height:1.8}
body:has(.menu)>footer{border-top:1px solid #a3b18a20;background:#0d130e;color:#899482}
body:has(.menu)>footer a{color:#c1cba8}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;transition-duration:.01ms!important}}
</style>`;

app.use((req, res, next) => {
  const originalSend = res.send;
  res.send = function (body) {
    if (typeof body === "string" && body.includes("</head>")) {
      body = body.replace("</head>", militaryThemeStyles + "</head>");
    }
    return originalSend.call(this, body);
  };
  next();
});

const PORT = process.env.PORT || 3000;
const ROBLOX_GROUP_ID = 149780285;
const ROBLOX_GROUP_URL = "https://www.roblox.com/pt/communities/149780285/EB-Ex-rcito-Brasileiro-do-soldado";

const AUTH_COOKIE = "eb_roblox_oauth_state";
const SESSION_COOKIE = "eb_roblox_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const AUTHORIZE_ENDPOINT = "https://apis.roblox.com/oauth/v1/authorize";
const TOKEN_ENDPOINT = "https://apis.roblox.com/oauth/v1/token";
const USERINFO_ENDPOINT = "https://apis.roblox.com/oauth/v1/userinfo";
const LOGIN_PATH = "/inicio";

const pendingBioCodes = new Map();
const rateLimitBuckets = new Map();
const pendingAuthorizations = new Map();
let cachedRoles = null;
let rolesCacheExpiresAt = 0;
let discordBot = null;
const discordLinkAuthorizations = new Map();

const databasePool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  : null;

async function initializeDatabase() {
  if (!databasePool) {
    console.warn("DATABASE_URL não configurada; os vínculos Discord não poderão ser armazenados.");
    return;
  }
  await databasePool.query(`
    CREATE TABLE IF NOT EXISTS discord_links (
      roblox_user_id VARCHAR(32) PRIMARY KEY,
      discord_user_id VARCHAR(32) NOT NULL UNIQUE,
      discord_username VARCHAR(100) NOT NULL DEFAULT '',
      linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await databasePool.query(`
    CREATE TABLE IF NOT EXISTS discord_webhooks (
      channel_id VARCHAR(32) PRIMARY KEY,
      webhook_id VARCHAR(32) NOT NULL UNIQUE,
      webhook_token TEXT NOT NULL,
      created_by VARCHAR(32) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await databasePool.query(`
    CREATE TABLE IF NOT EXISTS roblox_audit_notifications (
      audit_key VARCHAR(128) PRIMARY KEY,
      action_type VARCHAR(80) NOT NULL DEFAULT '',
      occurred_at TIMESTAMPTZ,
      payload JSONB NOT NULL,
      notified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await databasePool.query(`
    CREATE TABLE IF NOT EXISTS roblox_audit_sync_state (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      initialized BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await databasePool.query(`
    CREATE TABLE IF NOT EXISTS roblox_site_actions (
      id BIGSERIAL PRIMARY KEY,
      target_user_id VARCHAR(32) NOT NULL,
      action_type VARCHAR(80) NOT NULL,
      actor_user_id VARCHAR(32) NOT NULL,
      actor_username VARCHAR(100) NOT NULL,
      details JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      matched_at TIMESTAMPTZ
    )
  `);
  await databasePool.query("CREATE INDEX IF NOT EXISTS idx_roblox_site_actions_match ON roblox_site_actions (target_user_id, action_type, created_at DESC) WHERE matched_at IS NULL");
  await databasePool.query("CREATE TABLE IF NOT EXISTS discord_rank_role_mappings (guild_id VARCHAR(32) NOT NULL, roblox_role_id VARCHAR(32) NOT NULL, roblox_role_name VARCHAR(100) NOT NULL DEFAULT '', discord_role_ids JSONB NOT NULL DEFAULT '[]'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (guild_id, roblox_role_id))");
  await databasePool.query("CREATE TABLE IF NOT EXISTS discord_rank_managed_roles (guild_id VARCHAR(32) NOT NULL, discord_role_id VARCHAR(32) NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (guild_id, discord_role_id))");
  await databasePool.query(`
    CREATE TABLE IF NOT EXISTS roblox_login_logs (
      id BIGSERIAL PRIMARY KEY,
      roblox_user_id VARCHAR(32) NOT NULL,
      username VARCHAR(100) NOT NULL,
      display_name VARCHAR(100) NOT NULL DEFAULT '',
      auth_method VARCHAR(30) NOT NULL,
      rank_name VARCHAR(100) NOT NULL DEFAULT '',
      confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await databasePool.query("CREATE INDEX IF NOT EXISTS idx_roblox_login_logs_confirmed_at ON roblox_login_logs (confirmed_at DESC)");
  await databasePool.query("CREATE TABLE IF NOT EXISTS discord_ticket_configs (guild_id VARCHAR(32) PRIMARY KEY, panel_channel_id VARCHAR(32) NOT NULL, parent_category_id VARCHAR(32) NOT NULL, support_role_id VARCHAR(32) NOT NULL DEFAULT '', panel_title VARCHAR(256) NOT NULL DEFAULT 'Central de Atendimento', panel_description TEXT NOT NULL DEFAULT '', categories JSONB NOT NULL DEFAULT '[]'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  await databasePool.query("ALTER TABLE discord_ticket_configs ADD COLUMN IF NOT EXISTS panels JSONB NOT NULL DEFAULT '[]'::jsonb");
  await databasePool.query("CREATE TABLE IF NOT EXISTS discord_tickets (channel_id VARCHAR(32) PRIMARY KEY, guild_id VARCHAR(32) NOT NULL, opener_id VARCHAR(32) NOT NULL, category_key VARCHAR(40) NOT NULL, category_label VARCHAR(100) NOT NULL, claimed_by VARCHAR(32) NOT NULL DEFAULT '', status VARCHAR(20) NOT NULL DEFAULT 'open', ticket_title VARCHAR(100) NOT NULL DEFAULT '', ticket_details TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), closed_at TIMESTAMPTZ)");
  await databasePool.query("CREATE INDEX IF NOT EXISTS idx_discord_tickets_opener ON discord_tickets (guild_id, opener_id, status)");

  await databasePool.query(`
    INSERT INTO roblox_audit_sync_state (id, initialized)
    VALUES (1, FALSE)
    ON CONFLICT (id) DO NOTHING
  `);
  console.log("Banco PostgreSQL conectado; tabelas de vínculos e auditoria Roblox prontas.");
}

const databaseReady = initializeDatabase().catch((error) => {
  console.error("Falha ao preparar o banco PostgreSQL:", error.message);
  throw error;
});

async function getDiscordOAuthConfig() {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const redirectUri = process.env.DISCORD_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) return null;
  return { clientId, clientSecret, redirectUri };
}

async function requireDatabase() {
  if (!databasePool) throw new Error("O banco PostgreSQL não está configurado no servidor.");
  await databaseReady;
}

async function recordLoginConfirmation(account, method) {
  try {
    await requireDatabase();
    await databasePool.query(
      `INSERT INTO roblox_login_logs (roblox_user_id, username, display_name, auth_method, rank_name)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        String(account.userId),
        String(account.username || "Não informado").slice(0, 100),
        String(account.displayName || account.username || "").slice(0, 100),
        String(method).slice(0, 30),
        String(account.roleName || account.rank || "Não informado").slice(0, 100)
      ]
    );
  } catch (error) {
    console.warn("Não foi possível registrar a confirmação de login:", error.message);
  }
}

const HIERARCHY_SECTIONS = [
  { title: "[ADM-G] Administração Geral", ranks: [248, 249, 250, 251, 253, 254, 255], color: "#f6c453" },
  { title: "[Dev] Developer", ranks: [252], color: "#47d7ff" },
  { title: "[AC] Alto Comando do Exército", ranks: [150, 200], color: "#ff695f" },
  { title: "[ADM] Administração", ranks: [100, 101, 102], color: "#d8c8ff" },
  { title: "[OF-GEN] Oficiais Generais", ranks: [21, 22, 23, 24], color: "#e8ed40" },
  { title: "[OF-SP] Oficiais Superiores", ranks: [13, 14, 15], color: "#ff9b40" },
  { title: "[OF-IN] Oficiais Intermédiarios", ranks: [12], color: "#d7ad45" },
  { title: "[OF-SB] Oficiais Subalternos", ranks: [9, 10, 11], color: "#b36bff" },
  { title: "[PR-ES] Praças Especiais", ranks: [8], color: "#e6eb3e" },
  { title: "[GD] Graduados", ranks: [4, 5, 6, 7], color: "#71e84c" },
  { title: "[PR] Praças", ranks: [1, 2, 3], color: "#42d66b" },
];

app.use(express.json({ limit: "25kb" }));


function base64Url(buffer) {
  return buffer.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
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

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  return typeof secret === "string" && secret.length >= 32 ? secret : null;
}

function createSessionToken(account) {
  const secret = getSessionSecret();
  if (!secret) throw new Error("SESSION_SECRET precisa estar configurado com pelo menos 32 caracteres.");
  const payload = base64Url(Buffer.from(JSON.stringify({
    userId: String(account.userId),
    username: String(account.username || ""),
    displayName: String(account.displayName || account.username || ""),
    avatarUrl: String(account.avatarUrl || ""),
    verifiedWith: String(account.verifiedWith || "roblox"),
    expiresAt: Date.now() + SESSION_TTL_MS,
  })));
  const signature = base64Url(crypto.createHmac("sha256", secret).update(payload).digest());
  return payload + "." + signature;
}

function readSession(req) {
  const secret = getSessionSecret();
  if (!secret) return null;
  const parts = getCookie(req, SESSION_COOKIE).split(".");
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac("sha256", secret).update(parts[0]).digest();
  let received;
  try {
    received = Buffer.from(parts[1].replace(/-/g, "+").replace(/_/g, "/"), "base64");
  } catch (_error) {
    return null;
  }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    if (!/^\d+$/.test(String(payload.userId || "")) || !payload.username || Number(payload.expiresAt) <= Date.now()) return null;
    return payload;
  } catch (_error) {
    return null;
  }
}

function setSessionCookie(req, res, account) {
  const token = createSessionToken(account);
  const secure = req.secure || req.get("x-forwarded-proto") === "https";
  res.cookie(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_TTL_MS });
}

function requireAuth(req, res, next) {
  const session = readSession(req);
  if (!session) {
    if (req.method === "GET" && req.accepts("html")) return res.redirect("/entra-roblox?erro=sessao");
    return res.status(401).json({ error: "Sua sessão expirou. Entre novamente com a Roblox." });
  }
  req.robloxSession = session;
  next();
}

function requireActionRank(minRank, actionName) {
  return async (req, res, next) => {
    try {
      const membership = await getGroupMembership(req.robloxSession.userId, req.robloxSession.username);
      if (!membership.isGroupMember) {
        return res.status(403).json({ error: "Você precisa fazer parte do grupo Roblox para executar esta ação." });
      }
      if (membership.roleRank < minRank || membership.roleRank > 255) {
        return res.status(403).json({ error: "Seu Rank não tem permissão para " + actionName + ". Rank mínimo: " + minRank + "." });
      }
      req.actorMembership = membership;
      next();
    } catch (_error) {
      return res.status(502).json({ error: "Não foi possível validar seu Rank no grupo Roblox." });
    }
  };
}

async function requirePatentePermission(req, res, next) {
  return requireActionRank(9, "entregar patentes")(req, res, next);
}

const REVOCATION_AUTHORIZED_RANKS = new Set([25, 96, 97, 98, 99, 100, 101, 102, 150, 200, 248, 249, 250, 251, 252, 253, 254, 255]);

const PANEL_AUTHORIZED_RANKS = new Set([150, 200, 253, 254, 255]);
const WEBHOOK_PANEL_AUTHORIZED_RANKS = new Set([253, 254, 255]);
const WEBHOOK_TARGET_CHANNEL_ID = "1579845705873236158";

async function requirePanelPermission(req, res, next) {
  try {
    const membership = await getGroupMembership(req.robloxSession.userId, req.robloxSession.username);
    if (!membership.isGroupMember || !PANEL_AUTHORIZED_RANKS.has(Number(membership.roleRank))) {
      return res.status(403).json({ error: "Seu cargo não tem autorização para acessar o Painel." });
    }
    req.actorMembership = membership;
    next();
  } catch (_error) {
    return res.status(502).json({ error: "Não foi possível validar sua autorização para acessar o Painel." });
  }
}

async function requireWebhookPanelPermission(req, res, next) {
  try {
    const membership = await getGroupMembership(req.robloxSession.userId, req.robloxSession.username);
    if (!membership.isGroupMember || !WEBHOOK_PANEL_AUTHORIZED_RANKS.has(Number(membership.roleRank))) return res.status(403).send("Acesso negado. Somente os ranks 253, 254 e 255 podem acessar este painel.");
    req.actorMembership = membership;
    next();
  } catch (_error) {
    return res.status(502).send("Não foi possível validar sua autorização no grupo Roblox.");
  }
}
async function requireWebhookPanelApiPermission(req, res, next) {
  try {
    const membership = await getGroupMembership(req.robloxSession.userId, req.robloxSession.username);
    if (!membership.isGroupMember || !WEBHOOK_PANEL_AUTHORIZED_RANKS.has(Number(membership.roleRank))) return res.status(403).json({ error: "Somente os ranks 253, 254 e 255 podem usar o painel de Webhooks." });
    req.actorMembership = membership;
    next();
  } catch (_error) {
    return res.status(502).json({ error: "Não foi possível validar sua autorização no grupo Roblox." });
  }
}
async function requireRevocationPermission(req, res, next) {
  try {
    const membership = await getGroupMembership(req.robloxSession.userId, req.robloxSession.username);
    if (!membership.isGroupMember) return res.status(403).json({ error: "Você precisa fazer parte do grupo Roblox para acessar a revogação." });
    if (!REVOCATION_AUTHORIZED_RANKS.has(Number(membership.roleRank))) return res.status(403).json({ error: "Seu cargo não tem autorização para acessar a revogação." });
    req.actorMembership = membership;
    next();
  } catch (_error) {
    return res.status(502).json({ error: "Não foi possível validar sua autorização para revogar patentes." });
  }
}

function rateLimit(key, limit, windowMs) {
  return (req, res, next) => {
    const now = Date.now();
    const bucketKey = key + ":" + String(req.ip || req.socket.remoteAddress || "unknown");
    const current = rateLimitBuckets.get(bucketKey);
    if (!current || current.expiresAt <= now) {
      rateLimitBuckets.set(bucketKey, { count: 1, expiresAt: now + windowMs });
      return next();
    }
    current.count += 1;
    if (current.count > limit) return res.status(429).json({ error: "Muitas tentativas. Aguarde um pouco e tente novamente." });
    next();
  };
}

function getOAuthConfig() {
  const clientId = process.env.ROBLOX_CLIENT_ID;
  const clientSecret = process.env.ROBLOX_CLIENT_SECRET;
  const redirectUri = process.env.ROBLOX_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) return null;
  return { clientId, clientSecret, redirectUri };
}

function createBioCode() {
  const words = ["lobo","tigre","falcao","soldado","escudo","quartel","patria","capitao","fortaleza","comando","missao","bravo","vitoria","sentinela","batalhao","exercito","altivo","aguia","pantera","leao","onca","raposa","cavalo","lince","corvo","furao","javali","tubarao","golfinho","foguete","estrela","cometa","planeta","universo","galaxia","orbita","cosmos","meteoro","raio","trovao","tempestade","vendaval","furacao","nevasca","chama","brasa","fogo","gelo","vento","oceano","mar","rio","montanha","vale","floresta","deserto","ilha","horizonte","aurora","crepusculo","amanhecer","sol","lua","sombra","luz","brilho","cristal","diamante","rubi","safira","esmeralda","ouro","prata","aco","ferro","bronze","muralha","torre","castelo","forte","arsenal","estandarte","bandeira","honra","coragem","lealdade","justica","disciplina","lider","guardiao","protetor","vigia","sentinelao","explorador","pioneiro","vanguarda","legado","gloria","destino","renascer"];
  const word = words[crypto.randomInt(words.length)];
  return `eb-do-biel-${word}`;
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
  try {
    const response = await fetch(`https://groups.roblox.com/v2/users/${encodeURIComponent(userId)}/groups/roles`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Não foi possível consultar os grupos públicos deste perfil.");
    const result = await response.json();
    const membership = (result.data || []).find((item) => Number(item.group && item.group.id) === ROBLOX_GROUP_ID);
    if (!membership || !membership.role) return { isGroupMember: false, roleId: null, roleRank: 0, roleName: null, rank: `Não está no grupo · ${username}` };
    const roleName = String(membership.role.name || "Membro").trim();
    const bracketedRank = roleName.match(/\[[^\]]+\]/);
    return {
      isGroupMember: true,
      roleId: Number(membership.role.id),
      roleRank: Number(membership.role.rank) || 0,
      roleName,
      rank: `${bracketedRank ? bracketedRank[0] : roleName} ${username}`
    };
  } catch (_error) {
    return { isGroupMember: false, lookupFailed: true, roleId: null, roleRank: 0, roleName: null, rank: `Cargo indisponível · ${username}` };
  }
}

const ROLE_MANAGER_OWNER_USERNAME = "luis12e3672";
let roleManagerOwnerIdCache = "";
let roleManagerOwnerIdCacheExpiresAt = 0;

async function requireRoleManagerOwner(req, res, next) {
  try {
    if (!req.robloxSession || !/^\d+$/.test(String(req.robloxSession.userId || ""))) {
      return res.status(401).json({ error: "Entre com sua conta Roblox para continuar." });
    }
    if (!roleManagerOwnerIdCache || roleManagerOwnerIdCacheExpiresAt <= Date.now()) {
      const response = await fetch("https://users.roblox.com/v1/usernames/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames: [ROLE_MANAGER_OWNER_USERNAME], excludeBannedUsers: true }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Não foi possível validar a conta autorizada na Roblox.");
      const result = await response.json();
      const owner = (result.data || []).find(user =>
        String(user.name || "").toLowerCase() === ROLE_MANAGER_OWNER_USERNAME.toLowerCase()
      );
      if (!owner || !/^\d+$/.test(String(owner.id || ""))) throw new Error("A conta autorizada não foi encontrada na Roblox.");
      roleManagerOwnerIdCache = String(owner.id);
      roleManagerOwnerIdCacheExpiresAt = Date.now() + 30 * 60 * 1000;
    }
    if (String(req.robloxSession.userId) !== roleManagerOwnerIdCache) {
      return res.status(403).json({ error: "Acesso negado. O gerenciador é exclusivo da conta Roblox " + ROLE_MANAGER_OWNER_USERNAME + "." });
    }
    next();
  } catch (error) {
    return res.status(503).json({ error: error.message || "Não foi possível validar o acesso ao gerenciador." });
  }
}

const SITE_MAINTENANCE_MODE = process.env.SITE_MAINTENANCE_MODE !== "false";
const maintenancePage = `<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#111710"><title>Em manutenção | Exército Brasileiro</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;color:#edf0e7;background:radial-gradient(ellipse at 50% 0%,#39452a55,transparent 45%),#101510;font-family:Inter,system-ui,Arial,sans-serif}.card{width:min(100%,560px);padding:38px;border:1px solid #a3b18a45;border-radius:18px;background:linear-gradient(145deg,#1b251c,#141b15);box-shadow:0 24px 70px #0007;text-align:center}.mark{display:grid;place-items:center;width:54px;height:54px;margin:0 auto 22px;border:1px solid #c7a86a;border-radius:13px;color:#c7a86a;font-weight:950;letter-spacing:1px}.eyebrow{margin:0 0 10px;color:#c7a86a;font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase}h1{margin:0;font-size:clamp(27px,6vw,36px)}.description{margin:14px 0 24px;color:#b6c1aa;font-size:14px;line-height:1.7}.line{width:54px;height:2px;margin:0 auto 22px;background:#c7a86a}.admin{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 17px;border:1px solid #c7a86a;border-radius:9px;color:#171a13;background:linear-gradient(135deg,#d7bd83,#b99a5e);font-size:12px;font-weight:850;text-decoration:none}.foot{margin:22px 0 0;color:#7f8b79;font-size:11px}
</style></head><body><main class="card"><div class="mark">EB</div><p class="eyebrow">Portal oficial · Exército Brasileiro</p><h1>Estamos em manutenção</h1><div class="line"></div><p class="description">O portal está temporariamente fechado enquanto realizamos ajustes e atualizações. Em breve, estará disponível novamente.</p><a class="admin" href="/auth/roblox/iniciar">Acesso administrativo</a><p class="foot">Agradecemos pela compreensão.</p></main></body></html>`;

app.use((req, res, next) => {
  if (!SITE_MAINTENANCE_MODE) return next();
  if (req.path === "/auth/roblox/iniciar" || req.path === "/auth/roblox/callback") return next();
  const session = readSession(req);
  if (!session) return res.status(503).type("html").send(maintenancePage);
  req.robloxSession = session;
  return requireRoleManagerOwner(req, res, next);
});


const ROLE_MANAGER_PERMISSION_OPTIONS = [
  ["ViewChannel", "Ver canais"],
  ["SendMessages", "Enviar mensagens"],
  ["ReadMessageHistory", "Ler histórico de mensagens"],
  ["EmbedLinks", "Inserir links"],
  ["AttachFiles", "Anexar arquivos"],
  ["AddReactions", "Adicionar reações"],
  ["UseExternalEmojis", "Usar emojis externos"],
  ["ManageMessages", "Gerenciar mensagens"],
  ["CreateInstantInvite", "Criar convites"],
  ["Connect", "Conectar em canais de voz"],
  ["Speak", "Falar em canais de voz"],
  ["MuteMembers", "Silenciar membros"],
  ["DeafenMembers", "Ensurdecer membros"],
  ["MoveMembers", "Mover membros"],
  ["UseVAD", "Detecção de voz"],
  ["ChangeNickname", "Alterar próprio apelido"],
  ["ManageNicknames", "Gerenciar apelidos"],
  ["KickMembers", "Expulsar membros"],
  ["BanMembers", "Banir membros"],
  ["ModerateMembers", "Moderar membros"]
];
const ROLE_MANAGER_ALLOWED_PERMISSION_FLAGS = new Set(ROLE_MANAGER_PERMISSION_OPTIONS.map(([key]) => key));

async function getManageableDiscordGuild(guildId) {
  if (!discordBot || !discordBot.isReady()) throw new Error("O bot Discord está offline.");
  if (!/^\d{17,20}$/.test(String(guildId || ""))) throw new Error("Selecione um servidor Discord válido.");
  const guild = await discordBot.guilds.fetch(String(guildId));
  await guild.roles.fetch();
  const botMember = guild.members.me || await guild.members.fetchMe();
  if (!botMember.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
    throw new Error("O bot precisa da permissão Gerenciar Cargos neste servidor.");
  }
  return { guild, botMember };
}

function getRoleManagerPermissions(input) {
  const selected = Array.isArray(input) ? input : [];
  const flags = selected
    .filter(key => typeof key === "string" && ROLE_MANAGER_ALLOWED_PERMISSION_FLAGS.has(key))
    .map(key => PermissionsBitField.Flags[key]);
  return new PermissionsBitField(flags);
}

function isRoleBelowBot(role, botMember) {
  return Boolean(role && role.id !== role.guild.id && !role.managed && role.position < botMember.roles.highest.position);
}


const DISCORD_ROLE_IDS_BY_ROBLOX_ROLE = {
  "[Rec] Recruta": ["1574932087671099603", "1574932276062588959", "1574933528041357342"],
  "[Sld] Soldado": ["1574932087671099603", "1574932216893415536", "1574933528041357342"],
  "[Cb] Cabo": ["1574932087671099603", "1574932147695783957", "1574933528041357342"],
  "[3° Sgt] Terceiro Sargento": ["1574931397305442355", "1574931974228025415", "1574933528041357342"],
  "[2° Sgt] Segundo Sargento": ["1574931397305442355", "1574931899305168926", "1574933528041357342"],
  "[1° Sgt] Primeiro Sargento": ["1574931397305442355", "1574931819609198633", "1574933528041357342"],
  "[ST] Subtenente": ["1574931397305442355", "1575536596151836814", "1574933528041357342"],
  "[Cdt] Cadete": ["1575537166292099243", "1575537233241575424", "1574933528041357342"],
  "[Asp] Aspirante a Oficial": ["1576371832402083860", "1575516880146530304", "1574933528041357342", "1574933583775142059"],
  "[2° Ten] Segundo Tenente": ["1576371832402083860", "1574926519086620673", "1574933528041357342", "1574933583775142059"],
  "[1° Ten] Primeiro Tenente": ["1576371832402083860", "1574926431362875443", "1574933528041357342", "1574933583775142059"],
  "[Cap] Capitão": ["1575538431457755297", "1574923141908668541", "1574933528041357342", "1574933583775142059"],
  "[Maj] Major": ["1574919738306601151", "1574922870801440788", "1574933528041357342", "1574933583775142059"],
  "[Ten-Cel] Tenente Coronel": ["1574919738306601151", "1574922761871163593", "1574933528041357342", "1574933583775142059"],
  "[Cel] Coronel": ["1574919738306601151", "1574922634255409152", "1574933528041357342", "1574933583775142059"],
  "[Gen-Bda] General de Brigada": ["1574918055908352070", "1574918411077812284", "1574933528041357342", "1574933583775142059"],
  "[Gen-Div] General De Divisão": ["1574918055908352070", "1574918316420768036", "1574933528041357342", "1574933583775142059"],
  "[Gen-Ex] General Do Exército": ["1574918055908352070", "1574918211432874004", "1574933528041357342", "1574933583775142059"],
  "[SCmdt] Subcomandante - ExBr": ["1574911109532614776", "1574911661884575874", "1574933528041357342", "1574933583775142059", "1575201347664478319"],
  "[Cmdt] Comandante - ExBr": ["1574911109532614776", "1574911227182845982", "1574933528041357342", "1574933583775142059", "1575201347664478319"]
};
const DISCORD_MANAGED_ROLE_IDS = new Set(
  Object.values(DISCORD_ROLE_IDS_BY_ROBLOX_ROLE).flat()
);
async function getDiscordRolesForRobloxMembership(membership, guild) {
  if (!membership.isGroupMember) return { desired: [], managed: new Set(DISCORD_MANAGED_ROLE_IDS) };
  const currentRoleName = String(membership.roleName || "").trim();
  const normalizedRoleName = currentRoleName.toLocaleLowerCase("pt-BR");
  const roleEntry = Object.entries(DISCORD_ROLE_IDS_BY_ROBLOX_ROLE).find(([name]) =>
    name.toLocaleLowerCase("pt-BR") === normalizedRoleName
  );
  let desiredRoleIds = roleEntry ? [...roleEntry[1]] : ["1574933528041357342"];
  const managedRoleIds = new Set(DISCORD_MANAGED_ROLE_IDS);
  if (databasePool && guild) {
    await requireDatabase();
    const mappings = await databasePool.query("SELECT roblox_role_id, discord_role_ids FROM discord_rank_role_mappings WHERE guild_id = $1", [String(guild.id)]);
    for (const row of mappings.rows) {
      const ids = Array.isArray(row.discord_role_ids) ? row.discord_role_ids.map(String) : [];
      ids.forEach(id => managedRoleIds.add(id));
      if (String(row.roblox_role_id) === String(membership.roleId)) desiredRoleIds = ids;
    }
    const historicalManaged = await databasePool.query("SELECT discord_role_id FROM discord_rank_managed_roles WHERE guild_id = $1", [String(guild.id)]);
    historicalManaged.rows.forEach(row => managedRoleIds.add(String(row.discord_role_id)));
  }
  return { desired: [...new Set(desiredRoleIds)], managed: managedRoleIds };
}
async function syncDiscordRolesForMember(guild, discordUserId, membership) {
  const roleConfiguration = await getDiscordRolesForRobloxMembership(membership, guild);
  const desiredRoleIds = new Set(roleConfiguration.desired);
  const managedRoleIds = roleConfiguration.managed;
  const botMember = guild.members.me || await guild.members.fetchMe();
  let added = 0;
  let removed = 0;
  let missing = [];
  let lastError = null;

  await guild.roles.fetch();
  let member = await guild.members.fetch({ user: String(discordUserId), force: true });

  const oldManagedRoles = member.roles.cache.filter(role =>
    managedRoleIds.has(role.id) &&
    !role.managed &&
    role.position < botMember.roles.highest.position
  );

  if (oldManagedRoles.size) {
    await member.roles.remove(
      oldManagedRoles.map(role => role.id),
      "Limpeza dos cargos gerenciados antes de aplicar a patente atual do Roblox"
    );
    removed += oldManagedRoles.size;
  }

  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      await guild.roles.fetch();
      member = await guild.members.fetch({ user: String(discordUserId), force: true });

      const addRoles = [...desiredRoleIds].filter(id => {
        const role = guild.roles.cache.get(id);
        return role &&
          !role.managed &&
          role.position < botMember.roles.highest.position &&
          !member.roles.cache.has(id);
      });

      missing = [...desiredRoleIds].filter(id => {
        const role = guild.roles.cache.get(id);
        return !role || role.managed || role.position >= botMember.roles.highest.position;
      });

      if (addRoles.length) {
        await member.roles.add(addRoles, "Cargos definidos pela patente atual no grupo Roblox");
      }

      member = await guild.members.fetch({ user: String(discordUserId), force: true });
      const stillMissing = [...desiredRoleIds].filter(id => !member.roles.cache.has(id));
      missing = [...new Set([...missing, ...stillMissing])];

      if (stillMissing.length === 0) {
        added = [...desiredRoleIds].filter(id => member.roles.cache.has(id)).length;
        break;
      }

      lastError = new Error("Ainda faltam cargos após a tentativa " + attempt + ": " + stillMissing.join(", "));
    } catch (error) {
      lastError = error;
      console.warn("Tentativa " + attempt + "/4 de sincronização de cargos Discord falhou para " + discordUserId + ": " + error.message);
    }

    if (attempt < 4) await new Promise(resolve => setTimeout(resolve, 900));
  }

  member = await guild.members.fetch({ user: String(discordUserId), force: true });
  missing = [...desiredRoleIds].filter(id => !member.roles.cache.has(id));

  if (missing.length) {
    console.warn("Não foi possível aplicar todos os cargos Discord após 4 tentativas para " + discordUserId +
      ". Cargos pendentes: " + missing.join(", ") +
      (lastError ? ". Último erro: " + lastError.message : ""));
  }

  const remainingManagedExtras = member.roles.cache.filter(role =>
    managedRoleIds.has(role.id) && !desiredRoleIds.has(role.id)
  );
  if (remainingManagedExtras.size) {
    console.warn("Ainda existem cargos gerenciados antigos no membro " + discordUserId + ": " +
      remainingManagedExtras.map(role => role.id).join(", "));
  }

  return {
    added,
    removed,
    missing,
    remainingExtras: remainingManagedExtras.size,
    attempts: 4,
    success: missing.length === 0 && remainingManagedExtras.size === 0
  };
}
async function syncDiscordNicknameForLink(robloxUserId, discordUserId) {
  if (!discordBot || !discordBot.isReady()) return { updated: 0, skipped: true };
  const profileResponse = await fetch("https://users.roblox.com/v1/users/" + encodeURIComponent(robloxUserId), { signal: AbortSignal.timeout(10000) });
  if (!profileResponse.ok) throw new Error("Não foi possível consultar o perfil Roblox para sincronizar a conta.");
  const profile = await profileResponse.json();
  const username = String(profile.name || "").trim();
  if (!username) throw new Error("O nome de usuário Roblox não foi encontrado.");
  const membership = await getGroupMembership(robloxUserId, username);
  if (membership.lookupFailed) throw new Error("Não foi possível consultar a patente atual no grupo Roblox.");
  const roleName = String(membership.roleName || "").trim();
  const bracketStart = roleName.indexOf("[");
  const bracketEnd = roleName.indexOf("]", bracketStart + 1);
  const rankLabel = membership.isGroupMember
    ? (bracketStart >= 0 && bracketEnd > bracketStart ? roleName.slice(0, bracketEnd + 1) : "[" + (roleName || "Membro") + "]")
    : "Civil";
  const nickname = (rankLabel + " " + username).slice(0, 32);
  let updated = 0;
  let rolesAdded = 0;
  let rolesRemoved = 0;
  for (const guild of discordBot.guilds.cache.values()) {
    let member;
    try {
      member = await guild.members.fetch(String(discordUserId));
    } catch (error) {
      if (error.code !== 10007 && error.code !== 50013 && error.code !== 50001) console.warn("Não foi possível localizar o membro no servidor " + guild.id + ": " + error.message);
      continue;
    }
    try {
      if (member.nickname !== nickname && member.displayName !== nickname) {
        await member.setNickname(nickname, "Sincronização automática da patente Roblox");
        updated++;
      }
    } catch (error) {
      if (error.code !== 50013 && error.code !== 50001) console.warn("Não foi possível atualizar apelido no servidor " + guild.id + ": " + error.message);
    }
    try {
      const result = await syncDiscordRolesForMember(guild, discordUserId, membership);
      rolesAdded += result.added;
      rolesRemoved += result.removed;
    } catch (error) {
      console.warn("Não foi possível sincronizar cargos no servidor " + guild.id + ": " + error.message);
    }
  }
  return { updated, nickname, rolesAdded, rolesRemoved, roleRank: membership.roleRank, isGroupMember: membership.isGroupMember };
}

async function syncLinkedDiscordAccountAfterRankChange(robloxUserId) {
  if (!databasePool || !discordBot || !discordBot.isReady()) return;
  try {
    await requireDatabase();
    const links = await databasePool.query(
      "SELECT discord_user_id FROM discord_links WHERE roblox_user_id = $1 LIMIT 1",
      [String(robloxUserId)]
    );
    if (!links.rowCount) return;
    await syncDiscordNicknameForLink(String(robloxUserId), String(links.rows[0].discord_user_id));
    console.log("Cargos Discord sincronizados após alteração de patente Roblox: " + robloxUserId);
  } catch (error) {
    console.warn("Falha ao sincronizar cargos Discord após alteração de patente:", error.message);
  }
}

let nicknameSyncRunning = false;
async function syncAllLinkedDiscordNicknames() {
  if (nicknameSyncRunning || !discordBot || !discordBot.isReady() || !databasePool) return;
  nicknameSyncRunning = true;
  try {
    await requireDatabase();
    const links = await databasePool.query("SELECT roblox_user_id, discord_user_id FROM discord_links");
    for (const link of links.rows) {
      try {
        await syncDiscordNicknameForLink(link.roblox_user_id, link.discord_user_id);
      } catch (error) {
        console.warn(`Falha ao sincronizar apelido do vínculo Roblox ${link.roblox_user_id}:`, error.message);
      }
    }
  } catch (error) {
    console.error("Falha na sincronização periódica de apelidos:", error.message);
  } finally {
    nicknameSyncRunning = false;
  }
}

async function getGroupRoles() {
  if (cachedRoles && rolesCacheExpiresAt > Date.now()) return cachedRoles;
  const response = await fetch(`https://groups.roblox.com/v1/groups/${ROBLOX_GROUP_ID}/roles`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Não foi possível carregar a hierarquia pública do grupo.");
  const result = await response.json();
  cachedRoles = (result.roles || []).map((role) => ({
    id: Number(role.id),
    name: String(role.name || "Cargo"),
    rank: Number(role.rank) || 0,
    memberCount: Number(role.memberCount) || 0,
  }));
  rolesCacheExpiresAt = Date.now() + 5 * 60 * 1000;
  return cachedRoles;
}

function getRobloxBotCookie() {
  let cookie = String(process.env.ROBLOX_BOT_COOKIE || "").trim();
  cookie = cookie.replace(/^["']|["']$/g, "").trim();
  cookie = cookie.replace(/^(?:\.ROBLOSECURITY|ROBLOSECURITY)\s*=\s*/i, "").trim();
  if (!cookie) throw new Error("ROBLOX_BOT_COOKIE não configurado no servidor.");
  return cookie;
}

async function setRobloxGroupRole(userId, roleId) {
  const cookie = getRobloxBotCookie();

  const endpoint = `https://groups.roblox.com/v1/groups/${ROBLOX_GROUP_ID}/users/${encodeURIComponent(userId)}`;
  const headers = {
    "Content-Type": "application/json",
    "Cookie": `.ROBLOSECURITY=${cookie}`,
  };
  const body = JSON.stringify({ roleId: Number(roleId) });

  // 1ª chamada para obter o X-CSRF-TOKEN obrigatório da Roblox
  let response = await fetch(endpoint, { method: "PATCH", headers, body, signal: AbortSignal.timeout(12000) });
  if (response.status === 403) {
    const csrfToken = response.headers.get("x-csrf-token");
    if (!csrfToken) throw new Error("Cookie da conta bot inválido ou expirado (falha ao gerar token CSRF).");
    headers["x-csrf-token"] = csrfToken;
    response = await fetch(endpoint, { method: "PATCH", headers, body, signal: AbortSignal.timeout(12000) });
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const msg = errData.errors && errData.errors[0] && errData.errors[0].message;
    throw new Error(msg || `Erro HTTP ${response.status} ao alterar patente no grupo Roblox.`);
  }
}


async function robloxBotRequest(method, endpoint, body) {
  const cookie = getRobloxBotCookie();
  const headers = { "Cookie": ".ROBLOSECURITY=" + cookie };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const options = { method, headers, signal: AbortSignal.timeout(12000) };
  if (body !== undefined) options.body = JSON.stringify(body);
  let response = await fetch(endpoint, options);
  if (response.status === 403) {
    const csrfToken = response.headers.get("x-csrf-token");
    if (csrfToken) {
      headers["x-csrf-token"] = csrfToken;
      response = await fetch(endpoint, options);
    }
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message = data.errors && data.errors[0] && data.errors[0].message;
    throw new Error(message || "A Roblox recusou a operação (HTTP " + response.status + "). Confira as permissões da conta bot.");
  }
  return response.status === 204 ? {} : response.json().catch(() => ({}));
}

async function recordRobloxSiteAction(req, targetUser, actionType, details = {}) {
  if (!req.robloxSession || !targetUser || !targetUser.id) return;
  const actor = String(req.robloxSession.username || "Não informado");
  const oldRole = String(details.oldRole || "Não informada");
  const newRole = String(details.newRole || "Não informada");
  const reason = String(details.reason || "Não informado");
  const occurredAt = new Date();

  if (databasePool) {
    try {
      await requireDatabase();
      await databasePool.query(
        `INSERT INTO roblox_site_actions
          (target_user_id, action_type, actor_user_id, actor_username, details, matched_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
        [String(targetUser.id), String(actionType), String(req.robloxSession.userId),
          actor, JSON.stringify(details || {})]
      );
    } catch (databaseError) {
      console.error("Não foi possível registrar a atribuição da ação do site:", databaseError.message);
    }
  }

  if (!discordBot || !discordBot.isReady() || !process.env.DISCORD_LOG_CHANNEL_ID) return;
  try {
    const channel = await discordBot.channels.fetch(process.env.DISCORD_LOG_CHANNEL_ID);
    if (!channel || !channel.isTextBased() || typeof channel.send !== "function") {
      throw new Error("O canal de logs configurado não permite enviar mensagens.");
    }
    const title = actionType === "ChangeRank" ? "Patente atualizada"
      : actionType === "RemoveMember" ? "Membro removido"
      : actionType === "BanMember" ? "Membro banido" : "Ação no grupo";
    const embed = new EmbedBuilder()
      .setColor(0x42f59b)
      .setTitle(title)
      .addFields(
        { name: "Responsavel", value: actor.slice(0, 1024), inline: false },
        { name: "Membro", value: String(targetUser.name || targetUser.username || targetUser.id).slice(0, 1024), inline: false },
        { name: "Antiga Função", value: oldRole.slice(0, 1024), inline: false },
        { name: "Nova Função", value: newRole.slice(0, 1024), inline: false },
        { name: "Motivo informado", value: reason.slice(0, 1024), inline: false },
        { name: "Data e hora", value: occurredAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }), inline: false }
      )
      .setTimestamp(occurredAt);
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (sendError) {
    console.error("Falha ao enviar log instantâneo da ação do site:", sendError.message);
  }
}

function getAuditDescription(entry) {
  const raw = entry.description || entry.changeDescription || entry.target || entry.targetUser
    || entry.member || entry.metadata || entry.details || {};
  if (typeof raw === "string") {
    try { const parsed = JSON.parse(raw); if (parsed && typeof parsed === "object") return parsed; } catch (_error) {}
  }
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

function getAuditTargetId(entry) {
  const data = getAuditDescription(entry);
  const target = entry.user || entry.target || entry.affectedUser || entry.member || {};
  const value = data.TargetId || data.targetId || entry.userId || entry.targetUserId || target.userId || target.id;
  return value === undefined || value === null ? "" : String(value);
}

function auditEntryKey(entry) {
  const id = entry && (entry.id || entry.auditLogId || entry.auditId);
  const stable = id ? String(id) : JSON.stringify(entry || {});
  return crypto.createHash("sha256").update(stable).digest("hex");
}

function auditText(value) {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  try { return JSON.stringify(value); } catch (_error) { return String(value); }
}

function buildRobloxAuditEmbed(entry) {
  const action = String(entry.actionType || entry.action || "Atividade");
  const labels = {
    ChangeRank: "Patente atualizada", JoinGroup: "Membro entrou no grupo",
    LeaveGroup: "Membro saiu do grupo", RemoveMember: "Membro removido",
    BanMember: "Membro banido", UnbanMember: "Banimento removido",
    AssignRole: "Cargo atribuído", UnassignRole: "Cargo removido",
    PostStatus: "Aviso do grupo publicado", ChangeOwner: "Proprietário alterado",
    SpendGroupFunds: "Movimentação de fundos", UpdateRolesetRank: "Patente de cargo atualizada",
    UpdateRolesetData: "Dados de cargo atualizados", UpdateRoleSetPosition: "Posição de cargo atualizada",
    PublishAnnouncement: "Comunicado publicado", DeleteAnnouncement: "Comunicado removido"
  };
  const actorUser = entry.actor && entry.actor.user;
  const actor = entry.siteActorUsername
    || actorUser && (actorUser.username || actorUser.displayName || actorUser.name)
    || entry.actor && (entry.actor.username || entry.actor.name)
    || entry.actorUser && (entry.actorUser.username || entry.actorUser.name)
    || "Responsável não informado";
  const details = getAuditDescription(entry);
  const targetUser = entry.user || entry.target || entry.affectedUser || entry.member || {};
  const member = details.TargetName || details.targetName || targetUser.username
    || targetUser.displayName || targetUser.name || entry.targetUserName || "Não informado";
  const oldRole = details.OldRoleSetName || details.oldRoleSetName || details.oldRole
    || (action === "LeaveGroup" || action === "RemoveMember" || action === "BanMember" ? "Membro do grupo" : "Não informado");
  const newRole = details.NewRoleSetName || details.newRoleSetName || details.newRole
    || (action === "JoinGroup" || action === "UnbanMember" ? "Membro do grupo" : "Não informado");
  const reason = details.reason || details.Reason || details.motive || details.Motivo
    || details.message || details.Message || "Não informado";
  const timestampValue = entry.created || entry.createdAt || entry.timestamp || entry.createTime || entry.createdOn;
  const parsedTimestamp = timestampValue ? new Date(typeof timestampValue === "number" && timestampValue < 1000000000000 ? timestampValue * 1000 : timestampValue) : new Date();
  const timestamp = Number.isNaN(parsedTimestamp.getTime()) ? new Date() : parsedTimestamp;
  const title = labels[action] || "Atividade do grupo";
  const color = action === "BanMember" || action === "RemoveMember" ? 0xe05b5b
    : action === "ChangeRank" || action === "AssignRole" ? 0x42f59b : 0x4c91d9;
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .addFields(
      { name: "Responsavel", value: auditText(actor).slice(0, 1024), inline: false },
      { name: "Membro", value: auditText(member).slice(0, 1024), inline: false },
      { name: "Antiga Função", value: auditText(oldRole).slice(0, 1024), inline: false },
      { name: "Nova Função", value: auditText(newRole).slice(0, 1024), inline: false },
      { name: "Motivo informado", value: auditText(reason).slice(0, 1024), inline: false },
      { name: "Data e hora", value: timestamp.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }), inline: false }
    );
  return embed.setTimestamp(timestamp);
}

let robloxAuditSyncRunning = false;

async function syncRobloxGroupAudit() {
  if (robloxAuditSyncRunning || !databasePool || !process.env.ROBLOX_BOT_COOKIE
    || !discordBot || !discordBot.isReady() || !process.env.DISCORD_LOG_CHANNEL_ID) return;
  robloxAuditSyncRunning = true;
  try {
    await databaseReady;
    const channel = await discordBot.channels.fetch(process.env.DISCORD_LOG_CHANNEL_ID);
    if (!channel || !channel.isTextBased() || typeof channel.send !== "function") {
      throw new Error("O canal de logs configurado não permite enviar mensagens.");
    }
    const endpoint = new URL("https://groups.roblox.com/v1/groups/" + ROBLOX_GROUP_ID + "/audit-log");
    endpoint.searchParams.set("limit", "100");
    endpoint.searchParams.set("sortOrder", "Desc");
    const result = await robloxBotRequest("GET", endpoint.toString());
    const entries = Array.isArray(result.data) ? result.data
      : Array.isArray(result.auditLog) ? result.auditLog
      : Array.isArray(result.results) ? result.results : [];
    const stateResult = await databasePool.query("SELECT initialized FROM roblox_audit_sync_state WHERE id = 1");
    const bootstrap = !stateResult.rows[0] || !stateResult.rows[0].initialized;

    for (const entry of entries.slice().reverse()) {
      const occurred = entry.created || entry.createdAt || entry.timestamp || null;
      const key = auditEntryKey(entry);
      const inserted = await databasePool.query(
        `INSERT INTO roblox_audit_notifications (audit_key, action_type, occurred_at, payload)
         VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (audit_key) DO NOTHING
         RETURNING audit_key`,
        [key, String(entry.actionType || entry.action || "Atividade"), occurred, JSON.stringify(entry)]
      );
      if (!inserted.rowCount || bootstrap) continue;
      try {
        const targetId = getAuditTargetId(entry);
        const expectedAction = String(entry.actionType || entry.action || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (targetId) {
          const attributions = await databasePool.query(
            `SELECT action_type
             FROM roblox_site_actions
             WHERE target_user_id = $1
               AND matched_at IS NOT NULL
               AND created_at >= NOW() - INTERVAL '15 minutes'
             ORDER BY created_at DESC LIMIT 10`,
            [targetId]
          );
          const isSiteAction = attributions.rows.some(row =>
            String(row.action_type || "").toLowerCase().replace(/[^a-z0-9]/g, "") === expectedAction
          );
          if (isSiteAction) continue;
        }
        await channel.send({ embeds: [buildRobloxAuditEmbed(entry)], allowedMentions: { parse: [] } });
      } catch (sendError) {
        await databasePool.query("DELETE FROM roblox_audit_notifications WHERE audit_key = $1", [key]);
        throw sendError;
      }
    }

    if (bootstrap) {
      await databasePool.query(
        "UPDATE roblox_audit_sync_state SET initialized = TRUE, updated_at = NOW() WHERE id = 1"
      );
      console.log("Auditoria Roblox sincronizada; monitoramento de novas atividades iniciado.");
    }
  } catch (error) {
    console.error("Falha ao sincronizar auditoria Roblox com o Discord:", error.message);
  } finally {
    robloxAuditSyncRunning = false;
  }
}

async function removeRobloxGroupMember(userId) {
  const endpoint = "https://groups.roblox.com/v1/groups/" + ROBLOX_GROUP_ID + "/users/" + encodeURIComponent(userId);
  return robloxBotRequest("DELETE", endpoint);
}

async function banRobloxGroupMember(userId) {
  const endpoint = "https://groups.roblox.com/v1/groups/" + ROBLOX_GROUP_ID + "/bans/" + encodeURIComponent(userId);
  return robloxBotRequest("POST", endpoint);
}

async function processMemberAction(req, res, action) {
  if(action==="punir") action=String(req.body.action||"");
  if(!["rebaixar","exilio","ban"].includes(action)) return res.status(400).json({error:"Categoria de punição inválida."});
  if(action==="ban" && Number(req.actorMembership&&req.actorMembership.roleRank)<17) return res.status(403).json({error:"Banimentos exigem Rank 17 ou superior."});
  const username = typeof req.body.username === "string" ? req.body.username.trim().replace(/^@/, "") : "";
  const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 160) : "";
  const selectedUserId = req.body.userId === undefined || req.body.userId === null || req.body.userId === "" ? "" : String(req.body.userId);
  if (selectedUserId && !/^[0-9]{1,20}$/.test(selectedUserId)) {
    return res.status(400).json({ error: "Seleção de jogador inválida. Pesquise e selecione o membro novamente." });
  }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ error: "Informe um nick Roblox válido." });
  }

  try {
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado no Roblox." });
    if (selectedUserId && (!/^\d{1,20}$/.test(selectedUserId) || String(user.id) !== selectedUserId)) return res.status(400).json({ error: "O jogador selecionado não corresponde ao nick informado." });
    const membership = await getGroupMembership(user.id, user.name);
    if (!membership.isGroupMember) {
      return res.status(400).json({ error: "Este usuário não faz parte do grupo." });
    }
    if (req.actorMembership.roleRank <= membership.roleRank) {
      return res.status(403).json({ error: "Você só pode executar esta ação em membros com Rank inferior ao seu." });
    }

    let resultMessage = "";
    if (action === "rebaixar") {
      const roles = await getGroupRoles();
      const lowerRoles=roles.filter(role=>role.rank>0&&role.rank<membership.roleRank).sort((a,b)=>b.rank-a.rank);
      const targetRoleId=Number(req.body.roleId)||Number(lowerRoles[0]&&lowerRoles[0].id);
      const targetRole = roles.find((role) => role.id === targetRoleId);
      if (!targetRole || targetRole.rank <= 0 || targetRole.rank >= membership.roleRank || targetRole.rank >= req.actorMembership.roleRank) {
        return res.status(400).json({ error: "Selecione uma patente válida, inferior à atual do militar e à sua própria patente." });
      }
      await setRobloxGroupRole(user.id, targetRole.id);
    await syncLinkedDiscordAccountAfterRankChange(user.id);
      await recordRobloxSiteAction(req, user, "ChangeRank", { oldRole: membership.roleName, newRole: targetRole.name, reason });
      resultMessage = "@" + user.name + " foi rebaixado de " + membership.roleName + " para " + targetRole.name + ".";
    } else if (action === "exilio") {
      await removeRobloxGroupMember(user.id);
      await recordRobloxSiteAction(req, user, "RemoveMember", { reason });
      resultMessage = "@" + user.name + " foi exilado do grupo.";
    } else if (action === "ban") {
      await banRobloxGroupMember(user.id);
      await recordRobloxSiteAction(req, user, "BanMember", { reason });
      resultMessage = "@" + user.name + " foi banido do grupo.";
    } else {
      return res.status(400).json({ error: "Ação inválida." });
    }

    if (false && discordBot && discordBot.isReady() && process.env.DISCORD_LOG_CHANNEL_ID) {
      try {
        const channel = await discordBot.channels.fetch(process.env.DISCORD_LOG_CHANNEL_ID);
        if (channel && channel.isTextBased()) {
          const embed = new EmbedBuilder()
            .setColor(action === "ban" ? 0xff6b6b : action === "exilio" ? 0xffa34d : 0x42f59b)
            .setTitle("Registro de " + (action === "rebaixar" ? "Rebaixamento" : action === "exilio" ? "Exílio" : "Banimento"))
            .setDescription(resultMessage)
            .addFields(
              { name: "Responsável", value: req.robloxSession.username, inline: true },
              { name: "Motivo", value: reason || "Não informado", inline: true }
            )
            .setTimestamp();
          await channel.send({ embeds: [embed] });
        }
      } catch (error) {
        console.error("Falha ao enviar registro ao Discord:", error.message);
      }
    }
    return res.json({ success: true, message: resultMessage });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Não foi possível concluir a ação na Roblox." });
  }
}


const publicNavigationStyles = `<style id="eb-public-navigation-styles">
.eb-public-nav{position:sticky;top:0;z-index:100;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px max(5%,calc((100% - 1180px)/2));border-bottom:1px solid #c7a65a30;background:#10150ff2;backdrop-filter:blur(18px);box-shadow:0 8px 30px #0003}
.eb-public-nav .eb-brand{display:flex;align-items:center;gap:12px;color:#f3f1e8;font-size:13px;font-weight:900;letter-spacing:1.4px;text-decoration:none}
.eb-public-nav .eb-brand:before{content:"EB";display:grid;place-items:center;width:39px;height:39px;border:1px solid #b99a55;border-radius:10px;color:#d5bd80;background:linear-gradient(145deg,#273325,#141b15);font-size:13px;letter-spacing:0;box-shadow:inset 0 0 0 3px #b99a5518}
.eb-public-nav nav{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.eb-public-nav nav a{padding:9px 11px;border:1px solid transparent;border-radius:8px;color:#c3c8bc;font-size:11px;font-weight:800;letter-spacing:.35px;text-decoration:none;transition:.18s}
.eb-public-nav nav a:hover{border-color:#b99a5544;color:#e3cd91;background:#b99a5510}
.eb-public-footer{padding:22px;text-align:center;color:#828b7c;font-size:11px;letter-spacing:.3px}
.eb-public-footer a{margin:0 7px;color:#c5a85f;text-decoration:none}
@media(max-width:700px){.eb-public-nav{align-items:flex-start;flex-direction:column;padding:13px 18px}.eb-public-nav nav{gap:4px}.eb-public-nav nav a{padding:8px}}
</style>`;

const publicNavigation = `<header class="eb-public-nav"><a class="eb-brand" href="/">EB | EXÉRCITO BRASILEIRO</a><nav aria-label="Navegação principal"><a href="/portal">Portal</a><a href="/entra-roblox">Entrar com Roblox</a><a href="https://discord.gg/exercitobielebzinho" target="_blank" rel="noopener noreferrer">Discord</a><a href="/termos">Termos</a><a href="/privacidade">Privacidade</a></nav></header>`;

const publicFooter = `<footer class="eb-public-footer">Portal do Exército Brasileiro · <a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></footer>`;

const channelNavigationStyles = `<style id="channel-navigation-styles">
.channel-nav{display:grid;gap:14px;margin-top:22px;width:100%}.channel-category{overflow:hidden;border:1px solid #ffffff10;border-radius:12px;background:#ffffff04}.category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}.category-toggle:hover{color:#47ef98;background:#ffffff06}.category-chevron{color:#8f9d94;transition:transform .18s}.category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}.channel-list{display:grid;gap:4px;padding:0 6px 7px}.channel-list[hidden]{display:none}.channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}.channel-icon{width:18px;color:#82948a;text-align:center}.channel-link.active .channel-icon{color:#45ee98}.channel-page{max-width:980px;padding:28px;border:1px solid #16864c88;border-radius:19px;background:linear-gradient(135deg,#142019,#101419)}.channel-page h2{margin:0 0 12px;color:#f1f7f3;font-size:clamp(26px,4vw,36px)}.channel-page-intro{max-width:680px;margin:0;color:#c1c8d4;font-size:15px;line-height:1.75}.channel-eyebrow{margin:0 0 12px;color:#42f59b;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.channel-info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:24px}.channel-info-card{padding:16px;border:1px solid #ffffff14;border-radius:12px;background:#ffffff06}.channel-info-card strong{display:block;margin-bottom:7px}.channel-info-card span{color:#aebbb3;font-size:13px;line-height:1.6}.rules-document-shell{margin-top:24px;overflow:hidden;border:1px solid #42f59b30;border-radius:18px;background:linear-gradient(145deg,#111b15,#0b100d);box-shadow:0 18px 42px #0003}.rules-document-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px;border-bottom:1px solid #ffffff12}.rules-document-heading{display:grid;gap:5px}.rules-document-heading strong{color:#f0f7f2;font-size:16px}.rules-document-heading span{color:#9eafa4;font-size:12px}.rules-theme-toggle{min-height:40px;padding:9px 14px;border:1px solid #ffffff24;border-radius:10px;color:#e9f3ed;background:#ffffff09;font:800 12px Arial,sans-serif;cursor:pointer;white-space:nowrap}.rules-theme-toggle:hover,.rules-theme-toggle.active{border-color:#42f59b80;background:#42f59b16;color:#8efac0}.rules-document-tabs{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:14px;background:#ffffff04}.rules-document-tab{display:grid;gap:5px;min-height:68px;padding:13px 15px;text-align:left;border:1px solid #ffffff14;border-radius:11px;color:#e1ebe4;background:#ffffff05;font:inherit;cursor:pointer}.rules-document-tab strong{font-size:13px}.rules-document-tab span{color:#9eafa4;font-size:11px;font-weight:400}.rules-document-tab.active{border-color:#42f59b80;background:#42f59b12;box-shadow:inset 3px 0 #42f59b}.rules-document-tab.active span{color:#b6d8c3}.rules-document-frame-wrap{height:min(72vh,780px);background:#fff;transition:background .2s}.rules-document-frame-wrap.dark-mode{background:#fff}.rules-document-frame{width:100%;height:100%;border:0;background:#fff}.rules-document-frame.dark-mode{filter:none}.channel-footnote{margin-top:22px;padding:14px 16px;border-left:3px solid #42f59b;border-radius:8px;color:#aebbb3;background:#ffffff08;font-size:13px;line-height:1.65}.channel-action-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}.channel-action{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:11px 16px;border:1px solid #42f59b;border-radius:11px;color:#09130e;background:#42f59b;font-size:13px;font-weight:900;text-decoration:none;cursor:pointer}.channel-action:disabled{opacity:.6;cursor:wait}.channel-action.secondary{border-color:#ffffff26;color:#e8eee9;background:#ffffff0a}.deliver-panel{margin-top:24px;display:grid;gap:16px}.deliver-list{display:grid;gap:12px}.deliver-row{display:grid;grid-template-columns:1.2fr 1.3fr auto;gap:12px;align-items:end;padding:16px;border:1px solid #ffffff16;border-radius:14px;background:#ffffff05}.deliver-field{display:grid;gap:6px}.deliver-field label{color:#9eb0a5;font-size:11px;font-weight:800;letter-spacing:.8px;text-transform:uppercase}.deliver-input,.deliver-select{width:100%;padding:12px 14px;border:1px solid #3c4d43;border-radius:10px;color:#f2f7f4;background:#0c120f;font:inherit;font-size:13px;outline:none}.deliver-input:focus,.deliver-select:focus{border-color:#42f59b}.deliver-remove{min-height:43px;padding:0 14px;border:1px solid #ff6b6b44;border-radius:10px;color:#ff9e9e;background:#ff6b6b12;font-weight:800;cursor:pointer}.deliver-remove:disabled{opacity:.3;cursor:not-allowed}.deliver-reason{width:100%}.deliver-results{display:grid;gap:8px;margin-top:12px}.deliver-result-item{padding:11px 14px;border-radius:10px;font-size:13px;line-height:1.5}.deliver-result-item.ok{border:1px solid #42f59b44;background:#42f59b14;color:#8efac0}.deliver-result-item.err{border:1px solid #ff6b6b44;background:#ff6b6b14;color:#ffb4b4}@media(max-width:760px){.channel-page{padding:22px}.rules-document-header{align-items:flex-start;flex-direction:column}.rules-document-tabs{grid-template-columns:1fr}.rules-document-frame-wrap{height:65vh}.deliver-row{grid-template-columns:1fr}}

/* Navegação e páginas internas */
.channel-nav{gap:17px;margin-top:20px}
.channel-category{border-color:#ffffff12;background:#ffffff03;box-shadow:0 8px 22px #00000012}
.category-toggle{min-height:42px;padding:11px 12px;color:#9fb2a5;font-size:10px;letter-spacing:1.35px}
.category-toggle:hover{color:#55efa0}
.channel-list{gap:5px;padding:0 6px 8px}
.channel-link{min-height:40px;padding:10px 11px;border:1px solid transparent;font-size:13px;transition:background .16s,border-color .16s,color .16s}
.channel-link:hover{border-color:#ffffff0d;background:#ffffff0a}
.channel-link.active{border-color:#42f59b22;background:linear-gradient(90deg,#42f59b18,#42f59b05);box-shadow:inset 2px 0 #42f59b}
.channel-link.active .channel-icon{color:#55efa0}
.channel-page{border-color:#42f59b35;background:radial-gradient(ellipse at 100% 0%,#1d3a2855,transparent 48%),linear-gradient(145deg,#17231c,#101612);box-shadow:0 20px 50px #0003}
.channel-page-intro{color:#b5c4ba;line-height:1.8}
.channel-info-card{border-color:#ffffff16;background:linear-gradient(145deg,#ffffff08,#ffffff03);transition:transform .16s,border-color .16s}
.channel-info-card:hover{transform:translateY(-2px);border-color:#42f59b44}
.rules-document-shell{box-shadow:0 16px 40px #0003}
.channel-action{min-height:46px;border-radius:12px;box-shadow:0 7px 18px #18d87518;transition:transform .16s,filter .16s,border-color .16s}
.channel-action:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.08)}
.channel-action.secondary{box-shadow:none}
.deliver-panel{gap:18px}
.deliver-list{padding:18px;border:1px solid #ffffff16;border-radius:16px;background:linear-gradient(145deg,#ffffff07,#ffffff02);box-shadow:0 12px 30px #0002}
.deliver-field{gap:8px}
.deliver-field label{color:#b4c4b9;letter-spacing:.65px}
.deliver-input,.deliver-select{min-height:46px;border-color:#ffffff20;border-radius:11px;background:#0b110d;transition:border-color .16s,box-shadow .16s}
.deliver-input:focus,.deliver-select:focus{border-color:#42f59b;box-shadow:0 0 0 3px #42f59b18}
.deliver-results{gap:9px}
.deliver-result-item{border:1px solid #ffffff12;background:#ffffff06}
.deliver-result-item.ok{border-color:#42f59b44;background:#42f59b12}
.deliver-result-item.err{border-color:#ff6b6b44;background:#ff6b6b10}
.deliver-row{background:#ffffff06}
@media(max-width:760px){
 .channel-nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:4px}
 .channel-category{min-width:0}
 .category-toggle{min-height:40px;font-size:9px;letter-spacing:.8px}
 .channel-link{font-size:12px;padding:9px 8px}
 .channel-page{max-width:none}
}
@media(max-width:520px){
 .channel-nav{grid-template-columns:minmax(0,1fr);gap:8px}
 .channel-category{border-radius:11px}
 .channel-list{grid-template-columns:repeat(2,minmax(0,1fr))}
 .channel-link{min-width:0;gap:7px;font-size:11px}
 .channel-page h2{font-size:clamp(24px,7vw,32px)}
 .deliver-list{padding:13px}
 .deliver-row{padding:12px}
}
</style>`;

const channelNavigationScript = `<script id="channel-navigation-script">
(()=>{
  const sidebar=document.querySelector('.sidebar,aside');
  const dashboard=document.querySelector('.dashboard');
  if(!sidebar||!dashboard)return;
  let nav=sidebar.querySelector('.side-nav,nav');
  if(!nav){nav=document.createElement('nav');sidebar.append(nav)}

  const groups=[
    {title:'ENTRADA',channels:[
      {name:'Início',icon:'⌂',key:'inicio'},
      {name:'Discord',icon:'◉',key:'discord'},
      {name:'Regras',icon:'≡',key:'regras'},
      {name:'Termos de Serviço',icon:'§',key:'termos'},
      {name:'Privacidade',icon:'◇',key:'privacidade'}
    ]},
    {title:'Exército Brasileiro',channels:[
      {name:'Entregar',icon:'✦',key:'entregar'},
      {name:'Logs',icon:'▤',key:'logs'},
      {name:'Hierarquia',icon:'♧',key:'hierarquia'},
      {name:'Punições',icon:'⚖',key:'punicao'}
    ]}
  ];

  const pages={
    discord:{title:'Discord',icon:'◉',category:'Entrada',intro:'Faça parte da comunidade oficial do Exército Brasileiro e acompanhe avisos, treinamentos e atividades.',cards:[['Avisos','Acompanhe comunicados oficiais da comunidade.'],['Treinamentos','Confira as atividades divulgadas pela liderança.'],['Comunidade','Converse com os membros nos canais oficiais.']],action:'Entrar no servidor',url:'https://discord.gg/exercitobielebzinho'},
    regras:{title:'Regras',icon:'≡',category:'Entrada',intro:'Consulte os documentos oficiais diretamente nesta página.',cards:[['Regras Gerais','Leia as orientações completas da organização.'],['Normas e Procedimentos','Confira os procedimentos oficiais aplicáveis aos membros.']],rules:true},
    entregar:{title:'Entregar',icon:'✦',category:'Exército Brasileiro',intro:'Selecione o nick do militar e a nova patente. O bot atualizará o cargo no grupo Roblox substituindo automaticamente a patente anterior.',cards:[['Entrega','Informe o usuário Roblox e a nova patente.'],['Revogação','Cargos autorizados podem escolher uma patente de destino entre os Ranks 1 e 15.'],['Lote','Use o botão "+ Adicionar outra patente" para entregar várias de uma vez.']],deliver:true},
    logs:{title:'Logs',icon:'▤',category:'Exército Brasileiro',intro:'Consulte os registros de atividade e alterações realizadas no grupo Roblox.',cards:[['Auditoria Roblox','Os registros são carregados diretamente da auditoria do grupo.'],['Atualização','Use o botão para atualizar os registros mais recentes.']],logs:true},
    punicao:{title:'Punições',icon:'⚖',category:'Exército Brasileiro',intro:'Selecione o membro e a infração prevista nos documentos oficiais. O sistema identifica a medida disciplinar correspondente.',cards:[['Enquadramento','Escolha a base punitiva aplicável e informe o contexto.'],['Aplicação automática','A medida será definida pela categoria selecionada.'],['Registro','A ação e o motivo serão registrados nos logs.']],memberAction:'punicao'}
  };

  let inicioHTML=null;

  function saveInicio(){if(!inicioHTML)inicioHTML=dashboard.innerHTML}
  function setActive(key){nav.querySelectorAll('.channel-link').forEach(link=>{const on=link.dataset.channel===key;link.classList.toggle('active',on);on?link.setAttribute('aria-current','page'):link.removeAttribute('aria-current')})}
  function card(title,text){const article=document.createElement('article');article.className='channel-info-card';const strong=document.createElement('strong');strong.textContent=title;const span=document.createElement('span');span.textContent=text;article.append(strong,span);return article}

  async function mountDeliverUI(section){
    const panel=document.createElement('div');
    panel.className='deliver-panel';
    const tabs=document.createElement('div');
    tabs.className='channel-action-row';
    const deliveryTab=document.createElement('button');
    deliveryTab.type='button';
    deliveryTab.className='channel-action';
    deliveryTab.textContent='Entrega';
    const revokeTab=document.createElement('button');
    revokeTab.type='button';
    revokeTab.className='channel-action secondary';
    revokeTab.textContent='Revogação';
    const deliveryView=document.createElement('div');
    const revokeView=document.createElement('div');
    revokeView.hidden=true;
    const panelTab=document.createElement('button');
    panelTab.type='button';
    panelTab.className='channel-action secondary';
    panelTab.textContent='Painel';
    const panelView=document.createElement('div');
    panelView.hidden=true;
    tabs.append(deliveryTab);
    panel.append(tabs,deliveryView,revokeView,panelView);
    section.append(panel);
    function attachMemberAutocomplete(input){
      const list=document.createElement('div');
      list.style.cssText='display:grid;gap:5px;margin-top:4px;position:relative;z-index:20';
      input.parentElement.append(list);
      let timer=null;
      let requestNumber=0;
      input.addEventListener('input',()=>{
        delete input.dataset.robloxUserId;
        const value=input.value.trim().replace(/^@/,'');
        const current=++requestNumber;
        if(timer)clearTimeout(timer);
        list.replaceChildren();
        if(value.length<2)return;
        const loading=document.createElement('div');
        loading.className='deliver-result-item';
        loading.textContent='Pesquisando membros do grupo...';
        list.append(loading);
        timer=setTimeout(async()=>{
          try{
            const response=await fetch('/api/roblox/membros/buscar?q='+encodeURIComponent(value),{headers:{Accept:'application/json'}});
            const data=await response.json().catch(()=>({}));
            if(current!==requestNumber)return;
            if(!response.ok)throw new Error(data.error||'Falha na pesquisa de membros.');
            list.replaceChildren();
            if(!Array.isArray(data.members)||!data.members.length){
              const empty=document.createElement('div');
              empty.className='deliver-result-item';
              empty.textContent='Nenhum membro encontrado. Confira a escrita do nick.';
              list.append(empty);
              return;
            }
            data.members.forEach(member=>{
              const option=document.createElement('button');
              option.type='button';
              option.className='deliver-result-item';
              option.style.cssText='display:block;box-sizing:border-box;text-align:left;width:100%;min-height:44px;padding:12px 14px;border:1px solid #ffffff20;border-radius:9px;background:#101a14;color:#f2f7f4;cursor:pointer;touch-action:manipulation;pointer-events:auto';
              option.textContent=member.username+(member.displayName&&member.displayName!==member.username?' · '+member.displayName:'')+(member.roleName?' · '+member.roleName:'');
              option.addEventListener('click',()=>{
                input.value=member.username;
                input.dataset.robloxUserId=String(member.userId);
                input.dispatchEvent(new Event('change',{bubbles:true}));
                list.replaceChildren();
              });
              list.append(option);
            });
          }catch(error){
            if(current!==requestNumber)return;
            list.replaceChildren();
            const message=document.createElement('div');
            message.className='deliver-result-item err';
            message.textContent=error.message;
            list.append(message);
          }
        },220);
      });
      input.addEventListener('change',()=>{
        if(!input.dataset.robloxUserId)list.replaceChildren();
      });
      input.addEventListener('keydown',event=>{
        if(event.key==='Escape'){
          list.replaceChildren();
          return;
        }
        if(event.key==='Enter'){
          event.preventDefault();
          const firstOption=list.querySelector('button');
          if(firstOption)firstOption.click();
        }else if(event.key==='ArrowDown'){
          const firstOption=list.querySelector('button');
          if(firstOption){
            event.preventDefault();
            firstOption.focus();
          }
        }
      });
      return list;
    }
    function showTab(which){
      const isDelivery=which==='delivery';
      const isRevoke=which==='revoke';
      deliveryView.hidden=!isDelivery;
      revokeView.hidden=!isRevoke;
      panelView.hidden=which!=='panel';
      deliveryTab.className='channel-action'+(isDelivery?'':' secondary');
      if(revokeTab.isConnected)revokeTab.className='channel-action'+(isRevoke?'':' secondary');
      if(panelTab.isConnected)panelTab.className='channel-action'+(which==='panel'?'':' secondary');
    }
    let availableRoles=[];
    try{
      const res=await fetch('/api/roblox/hierarquia');
      const data=await res.json();
      if(res.ok&&Array.isArray(data.sections))data.sections.forEach(sec=>(sec.roles||[]).forEach(r=>{
        if(r.id&&r.rank>0&&r.rank<255)availableRoles.push({id:r.id,rank:r.rank,name:r.name,section:sec.title});
      }));
    }catch(_e){}
    const deliverForm=document.createElement('div');
    deliverForm.className='deliver-list';
    const nickWrap=document.createElement('div');
    nickWrap.className='deliver-field';
    const nickLabel=document.createElement('label');
    nickLabel.textContent='Nome / Nick no Roblox';
    const nickInput=document.createElement('input');
    nickInput.className='deliver-input';
    nickInput.maxLength=20;
    nickInput.placeholder='Digite o nick do militar';
    nickInput.autocomplete='off';
    nickWrap.append(nickLabel,nickInput);
    attachMemberAutocomplete(nickInput);
    const lookupButton=document.createElement('button');
    lookupButton.type='button';
    lookupButton.className='channel-action secondary';
    lookupButton.textContent='Consultar patente atual';
    const currentRankBox=document.createElement('div');
    currentRankBox.className='deliver-results';
    const reasonWrap=document.createElement('div');
    reasonWrap.className='deliver-field';
    const reasonLabel=document.createElement('label');
    reasonLabel.textContent='Motivo da promoção (obrigatório)';
    const reasonInput=document.createElement('input');
    reasonInput.className='deliver-input';
    reasonInput.maxLength=160;
    reasonInput.placeholder='Ex: Aprovado no treinamento';
    reasonWrap.append(reasonLabel,reasonInput);
    const submitButton=document.createElement('button');
    submitButton.type='button';
    submitButton.className='channel-action';
    submitButton.textContent='Promover uma patente';
    submitButton.disabled=true;
    const deliveryResults=document.createElement('div');
    deliveryResults.className='deliver-results';
    deliverForm.append(nickWrap,lookupButton,currentRankBox,reasonWrap,submitButton,deliveryResults);
    deliveryView.append(deliverForm);
    let checkedMember=null;
    lookupButton.addEventListener('click',async()=>{
      currentRankBox.replaceChildren();
      deliveryResults.replaceChildren();
      submitButton.disabled=true;
      checkedMember=null;
      const username=nickInput.value.trim().replace(/^@/,'');
      if(!/^[A-Za-z0-9_]{3,20}$/.test(username)){
        const err=document.createElement('div');
        err.className='deliver-result-item err';
        err.textContent='Digite um nick Roblox válido.';
        currentRankBox.append(err);
        return;
      }
      lookupButton.disabled=true;
      lookupButton.textContent='Consultando...';
      try{
        const selectedUserId=nickInput.dataset.robloxUserId||'';
        const response=await fetch('/api/roblox/membros/'+encodeURIComponent(username)+'/patente-atual'+(selectedUserId?'?userId='+encodeURIComponent(selectedUserId):''),{headers:{Accept:'application/json'}});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||'Não foi possível consultar a patente atual.');
        checkedMember={username:data.username,userId:data.userId,currentRank:Number(data.currentRank),nextRoleId:Number(data.nextRoleId),currentRole:data.currentRole,nextRole:data.nextRole};
        const current=document.createElement('div');
        current.className='deliver-result-item';
        current.textContent='Patente atual: ['+data.currentRank+'] '+data.currentRole;
        const next=document.createElement('div');
        next.className='deliver-result-item ok';
        next.textContent='Próxima patente: ['+data.nextRank+'] '+data.nextRole;
        currentRankBox.append(current,next);
        submitButton.disabled=false;
      }catch(error){
        const err=document.createElement('div');
        err.className='deliver-result-item err';
        err.textContent=error.message;
        currentRankBox.append(err);
      }finally{
        lookupButton.disabled=false;
        lookupButton.textContent='Consultar patente atual';
      }
    });
    nickInput.addEventListener('input',()=>{
      delete nickInput.dataset.robloxUserId;
      checkedMember=null;
      submitButton.disabled=true;
      currentRankBox.replaceChildren();
      deliveryResults.replaceChildren();
    });
    submitButton.addEventListener('click',async()=>{
      deliveryResults.replaceChildren();
      const reason=reasonInput.value.trim();
      if(!checkedMember){
        const err=document.createElement('div');
        err.className='deliver-result-item err';
        err.textContent='Consulte a patente atual antes de promover.';
        deliveryResults.append(err);
        return;
      }
      if(!reason){
        const err=document.createElement('div');
        err.className='deliver-result-item err';
        err.textContent='Informe o motivo da promoção.';
        deliveryResults.append(err);
        return;
      }
      submitButton.disabled=true;
      submitButton.textContent='Promovendo...';
      try{
        const response=await fetch('/api/roblox/patentes/entregar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:checkedMember.username,userId:checkedMember.userId,reason})});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||'Não foi possível promover o militar.');
        const ok=document.createElement('div');
        ok.className='deliver-result-item ok';
        ok.textContent='✓ @'+data.username+': promovido de '+data.oldRole+' para '+data.newRole+'.';
        deliveryResults.append(ok);
        currentRankBox.replaceChildren();
        checkedMember=null;
        nickInput.value='';
        delete nickInput.dataset.robloxUserId;
        reasonInput.value='';
      }catch(error){
        const err=document.createElement('div');
        err.className='deliver-result-item err';
        err.textContent=error.message;
        deliveryResults.append(err);
      }finally{
        submitButton.disabled=!checkedMember;
        submitButton.textContent='Promover uma patente';
      }
    });
    let revokeAllowed=false;
    try{
      const permissionResponse=await fetch('/api/roblox/revogacao/permissao',{headers:{Accept:'application/json'}});
      const permission=await permissionResponse.json().catch(()=>({}));
      revokeAllowed=permissionResponse.ok&&permission.allowed===true;
    }catch(_e){}
    if(revokeAllowed){
      tabs.append(revokeTab);
      const usernameWrap=document.createElement('div');
      usernameWrap.className='deliver-field';
      const usernameLabel=document.createElement('label');
      usernameLabel.textContent='Nick no Roblox';
      const usernameInput=document.createElement('input');
      usernameInput.className='deliver-input';
      usernameInput.maxLength=20;
      usernameInput.placeholder='Ex: Soldado_Biel';
      usernameWrap.append(usernameLabel,usernameInput);
      attachMemberAutocomplete(usernameInput);
      const roleWrap=document.createElement('div');
      roleWrap.className='deliver-field';
      const roleLabel=document.createElement('label');
      roleLabel.textContent='Patente de destino (Rank 1 a 15)';
      const roleSelect=document.createElement('select');
      roleSelect.className='deliver-select';
      const placeholder=document.createElement('option');
      placeholder.value='';
      placeholder.textContent='Selecione a patente...';
      roleSelect.append(placeholder);
      availableRoles.filter(role=>role.rank>=1&&role.rank<=15).sort((a,b)=>a.rank-b.rank).forEach(role=>{
        const option=document.createElement('option');
        option.value=String(role.id);
        option.textContent=role.name;
        roleSelect.append(option);
      });
      roleWrap.append(roleLabel,roleSelect);
      const reasonWrap2=document.createElement('div');
      reasonWrap2.className='deliver-field';
      const reasonLabel=document.createElement('label');
      reasonLabel.textContent='Motivo da revogação';
      const reasonInput=document.createElement('input');
      reasonInput.className='deliver-input';
      reasonInput.maxLength=160;
      reasonInput.placeholder='Informe o motivo';
      reasonWrap2.append(reasonLabel,reasonInput);
      const revokeButton=document.createElement('button');
      revokeButton.type='button';
      revokeButton.className='channel-action';
      revokeButton.textContent='Confirmar revogação';
      const revokeResults=document.createElement('div');
      revokeResults.className='deliver-results';
      revokeView.append(usernameWrap,roleWrap,reasonWrap2,revokeButton,revokeResults);
      revokeTab.addEventListener('click',()=>showTab('revoke'));
      deliveryTab.addEventListener('click',()=>showTab('delivery'));
      revokeButton.addEventListener('click',async()=>{
        revokeResults.replaceChildren();
        const username=usernameInput.value.trim().replace(/^@/,'');
        const userId=usernameInput.dataset.robloxUserId||'';
        const roleId=roleSelect.value;
        const reason=reasonInput.value.trim();
        if(!username||!roleId||!reason){
          const err=document.createElement('div');
          err.className='deliver-result-item err';
          err.textContent='Preencha o nick, a patente de destino e o motivo da revogação.';
          revokeResults.append(err);
          return;
        }
        revokeButton.disabled=true;
        revokeButton.textContent='Revogando patente...';
        try{
          const response=await fetch('/api/roblox/patentes/revogar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,userId,roleId:Number(roleId),reason})});
          const data=await response.json();
          if(!response.ok)throw new Error(data.error||'Não foi possível revogar a patente.');
          const ok=document.createElement('div');
          ok.className='deliver-result-item ok';
          ok.textContent='✓ @'+data.username+': patente alterada de '+data.oldRole+' para '+data.newRole+'.';
          revokeResults.append(ok);
          usernameInput.value='';
          delete usernameInput.dataset.robloxUserId;
          roleSelect.value='';
          reasonInput.value='';
        }catch(error){
          const err=document.createElement('div');
          err.className='deliver-result-item err';
          err.textContent=error.message;
          revokeResults.append(err);
        }finally{
          revokeButton.disabled=false;
          revokeButton.textContent='Confirmar revogação';
        }
      });
    }
    let panelAllowed=false;
    try{
      const permissionResponse=await fetch('/api/roblox/painel/permissao',{headers:{Accept:'application/json'}});
      const permission=await permissionResponse.json().catch(()=>({}));
      panelAllowed=permissionResponse.ok&&permission.allowed===true;
    }catch(_e){}
    if(panelAllowed){
      tabs.append(panelTab);
      const panelUserWrap=document.createElement('div');
      panelUserWrap.className='deliver-field';
      const panelUserLabel=document.createElement('label');
      panelUserLabel.textContent='Nick no Roblox';
      const panelUserInput=document.createElement('input');
      panelUserInput.className='deliver-input';
      panelUserInput.maxLength=20;
      panelUserInput.placeholder='Digite o nick do militar';
      panelUserInput.autocomplete='off';
      panelUserWrap.append(panelUserLabel,panelUserInput);
      attachMemberAutocomplete(panelUserInput);
      const panelRoleWrap=document.createElement('div');
      panelRoleWrap.className='deliver-field';
      const panelRoleLabel=document.createElement('label');
      panelRoleLabel.textContent='Cargo de destino';
      const panelRoleSelect=document.createElement('select');
      panelRoleSelect.className='deliver-select';
      const panelRolePlaceholder=document.createElement('option');
      panelRolePlaceholder.value='';
      panelRolePlaceholder.textContent='Selecione o cargo...';
      panelRoleSelect.append(panelRolePlaceholder);
      availableRoles.filter(role=>role.rank>0&&role.rank<255).sort((a,b)=>a.rank-b.rank).forEach(role=>{
        const option=document.createElement('option');
        option.value=String(role.id);
        option.textContent='['+role.rank+'] '+role.name;
        panelRoleSelect.append(option);
      });
      panelRoleWrap.append(panelRoleLabel,panelRoleSelect);
      const panelReasonWrap=document.createElement('div');
      panelReasonWrap.className='deliver-field';
      const panelReasonLabel=document.createElement('label');
      panelReasonLabel.textContent='Motivo da alteração';
      const panelReasonInput=document.createElement('input');
      panelReasonInput.className='deliver-input';
      panelReasonInput.maxLength=160;
      panelReasonInput.placeholder='Informe o motivo';
      panelReasonWrap.append(panelReasonLabel,panelReasonInput);
      const panelSubmit=document.createElement('button');
      panelSubmit.type='button';
      panelSubmit.className='channel-action';
      panelSubmit.textContent='Alterar cargo';
      const panelResults=document.createElement('div');
      panelResults.className='deliver-results';
      panelView.append(panelUserWrap,panelRoleWrap,panelReasonWrap,panelSubmit,panelResults);
      panelTab.addEventListener('click',()=>showTab('panel'));
      panelSubmit.addEventListener('click',async()=>{
        panelResults.replaceChildren();
        const username=panelUserInput.value.trim().replace(/^@/,'');
        const userId=panelUserInput.dataset.robloxUserId||'';
        const roleId=panelRoleSelect.value;
        const reason=panelReasonInput.value.trim();
        if(!username||!userId||!roleId||!reason){
          const err=document.createElement('div');
          err.className='deliver-result-item err';
          err.textContent='Selecione um membro na pesquisa, escolha o cargo e informe o motivo.';
          panelResults.append(err);
          return;
        }
        if(!window.confirm('Confirma a alteração do cargo de @'+username+'?'))return;
        panelSubmit.disabled=true;
        panelSubmit.textContent='Alterando cargo...';
        try{
          const response=await fetch('/api/roblox/patentes/painel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,userId,roleId:Number(roleId),reason})});
          const data=await response.json();
          if(!response.ok)throw new Error(data.error||'Não foi possível alterar o cargo.');
          const ok=document.createElement('div');
          ok.className='deliver-result-item ok';
          ok.textContent='✓ @'+data.username+': cargo alterado de '+data.oldRole+' para '+data.newRole+'.';
          panelResults.append(ok);
          panelUserInput.value='';
          delete panelUserInput.dataset.robloxUserId;
          panelRoleSelect.value='';
          panelReasonInput.value='';
        }catch(error){
          const err=document.createElement('div');
          err.className='deliver-result-item err';
          err.textContent=error.message;
          panelResults.append(err);
        }finally{
          panelSubmit.disabled=false;
          panelSubmit.textContent='Alterar cargo';
        }
      });
    }
  }

  async function mountMemberActionUI(section, action){
    const panel=document.createElement('div');
    panel.className='deliver-panel';
    const usernameWrap=document.createElement('div');
    usernameWrap.className='deliver-field';
    const usernameLabel=document.createElement('label');
    usernameLabel.textContent='Nick no Roblox';
    const usernameInput=document.createElement('input');
    usernameInput.className='deliver-input';
    usernameInput.placeholder='Digite parte do nick para pesquisar...';
    usernameInput.maxLength=20;
    usernameInput.autocomplete='off';
    usernameWrap.append(usernameLabel,usernameInput);
    panel.append(usernameWrap);
    const memberInfo=document.createElement('div');
    memberInfo.className='deliver-results';
    panel.append(memberInfo);
    let selectedMember=null;
    const suggestions=document.createElement('div');
    suggestions.style.cssText='display:grid;gap:5px;margin-top:4px;position:relative;z-index:20';
    usernameWrap.append(suggestions);
    let searchTimer=null;
    let searchSequence=0;
    usernameInput.addEventListener('input',()=>{
      selectedMember=null;
      memberInfo.replaceChildren();
      delete usernameInput.dataset.robloxUserId;
      const query=usernameInput.value.trim().replace(/^@/,'');
      const sequence=++searchSequence;
      if(searchTimer)clearTimeout(searchTimer);
      suggestions.replaceChildren();
      if(query.length<2)return;
      const loading=document.createElement('div');
      loading.className='deliver-result-item';
      loading.textContent='Pesquisando membros do grupo...';
      suggestions.append(loading);
      searchTimer=setTimeout(async()=>{
        try{
          const response=await fetch('/api/roblox/membros/buscar?q='+encodeURIComponent(query),{headers:{Accept:'application/json'}});
          const data=await response.json();
          if(sequence!==searchSequence)return;
          suggestions.replaceChildren();
          if(!response.ok)throw new Error(data.error||'Não foi possível pesquisar membros.');
          if(!Array.isArray(data.members)||!data.members.length){
            const empty=document.createElement('div');
            empty.className='deliver-result-item';
            empty.textContent='Nenhum membro encontrado no grupo.';
            suggestions.append(empty);
            return;
          }
          data.members.forEach(member=>{
            const option=document.createElement('button');
            option.type='button';
            option.className='deliver-result-item';
            option.style.cssText='display:block;box-sizing:border-box;text-align:left;width:100%;min-height:44px;padding:12px 14px;border:1px solid #ffffff20;border-radius:9px;background:#101a14;color:#f2f7f4;cursor:pointer;touch-action:manipulation;pointer-events:auto';
            option.textContent=member.username+(member.displayName&&member.displayName!==member.username?' · '+member.displayName:'')+(member.roleName?' · '+member.roleName:'');
            const selectMember=()=>{
              selectedMember=member;
              usernameInput.value=member.username;
              usernameInput.dataset.robloxUserId=String(member.userId);
              suggestions.replaceChildren();
              memberInfo.replaceChildren();
              const info=document.createElement('div');
              info.className='deliver-result-item ok';
              info.textContent='Membro selecionado: '+member.username+' · Patente atual: '+(member.roleName||'Não informada')+' (Rank '+member.roleRank+').';
              memberInfo.append(info);
              if(roleSelect)populateLowerRanks(member.roleRank);
            };
            option.addEventListener('click',selectMember);
            suggestions.append(option);
          });
        }catch(error){
          if(sequence!==searchSequence)return;
          suggestions.replaceChildren();
          const failed=document.createElement('div');
          failed.className='deliver-result-item err';
          failed.textContent=error.message;
          suggestions.append(failed);
        }
      },220);
    });
    usernameInput.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        suggestions.replaceChildren();
      }else if(event.key==='Enter'){
        event.preventDefault();
        const firstSuggestion=suggestions.querySelector('button');
        if(firstSuggestion)firstSuggestion.click();
      }else if(event.key==='ArrowDown'){
        const firstSuggestion=suggestions.querySelector('button');
        if(firstSuggestion){
          event.preventDefault();
          firstSuggestion.focus();
        }
      }
    });
    let roleSelect=null;
    let availableRoles=[];
    function populateLowerRanks(currentRank){
      if(!roleSelect)return;
      roleSelect.replaceChildren();
      const first=document.createElement('option');
      first.value='';
      first.textContent='Selecione a patente...';
      roleSelect.append(first);
      availableRoles.filter(role=>role.rank>0&&role.rank<Number(currentRank)).forEach(role=>{
        const option=document.createElement('option');
        option.value=String(role.id);
        option.textContent=role.name;
        roleSelect.append(option);
      });
      if(action==='punicao'&&roleSelect.options.length>1)roleSelect.selectedIndex=1;
      if(roleSelect.options.length===1){
        const empty=document.createElement('option');
        empty.disabled=true;
        empty.textContent='Não há patentes inferiores disponíveis';
        roleSelect.append(empty);
      }
    }
    if(action==='rebaixar'||action==='punicao'){
      const roleWrap=document.createElement('div');
      roleWrap.className='deliver-field';
      const roleLabel=document.createElement('label');
      roleLabel.textContent='Nova patente inferior';
      roleSelect=document.createElement('select');
      roleSelect.className='deliver-select';
      const placeholder=document.createElement('option');
      placeholder.value='';
      placeholder.textContent='Carregando patentes...';
      roleSelect.append(placeholder);
      roleWrap.append(roleLabel,roleSelect);
      roleWrap.hidden=action==='punicao';
      panel.append(roleWrap);
      try{
        const response=await fetch('/api/roblox/hierarquia');
        const data=await response.json();
        roleSelect.replaceChildren();
        const first=document.createElement('option');
        first.value='';
        first.textContent='Selecione a patente...';
        roleSelect.append(first);
        availableRoles=(data.sections||[]).flatMap(sec=>sec.roles||[]).filter(role=>role.id&&role.rank>0&&role.rank<255);
        if(selectedMember)populateLowerRanks(selectedMember.roleRank);
      }catch(_error){
        roleSelect.replaceChildren();
        const option=document.createElement('option');
        option.value='';
        option.textContent='Não foi possível carregar as patentes';
        roleSelect.append(option);
      }
    }
    const disciplinaryCategories=[
      ['R-08','Atingir três advertências escritas','rebaixar'],['R-14','Insuficiência para a patente','rebaixar'],['R-15','Acusar sem provas ou falsificar evidências','rebaixar'],['R-16','Humilhar ou tratar alguém com descaso','rebaixar'],['R-22','Parcialidade em denúncia ou assunto interno','rebaixar'],['R-25','Inatividade de oficial por 15 dias','rebaixar'],
      ['R-10','Infração de Grau IV cometida por Recruta','exilio'],['R-11','Atingir três exílios','exilio'],['R-17','Atos que desmoralizam o Exército','exilio'],['R-18','Uso de meios impróprios para obter vantagens','exilio'],['R-19','Troca de favores por tratamento preferencial','exilio'],['R-20','Omissão na aplicação de sanções disciplinares','exilio'],['R-21','Uso mal-intencionado das bases punitivas','exilio'],['R-23','Participar de outro exército enquanto ativo no EB','exilio'],['R-24','Compartilhar conta enquanto ativo no EB','exilio'],['R-27','Conduta discriminatória','exilio'],['R-29','Vazamento de informações sigilosas','exilio'],['R-34','Uso de conta alternativa para cometer infrações','exilio'],['R-35','Uso mal-intencionado de permissões','exilio'],['R-36','Abuso de autoridade','exilio'],['R-37','Spawn kill','exilio'],['R-38','Abuso de gamepass sendo militar','exilio'],['R-43','Xingamentos para ofender usuário','exilio'],['R-58','Instituição vinculada ao jogo sem autorização','exilio'],
      ['R-12','Postar conteúdo NSFW','ban'],['R-13','Postar conteúdo de cunho adulto','ban'],['R-28','Uso de exploit','ban'],['R-30','Divulgar informações falsas ou prejudiciais','ban'],['R-31','Participar ou organizar raid contra o Exército','ban'],['R-32','Abuso de comandos','ban'],['R-33','Usar conta alternativa para contornar punição','ban'],['R-44','Invadir organização militar inimiga','ban'],['R-46','Divulgar outro Exército por mensagem privada','ban'],['R-48','Divulgar informações falsas para prejudicar alguém','ban'],['R-49','Divulgar dados pessoais','ban'],['R-54','Apologia a crimes ou incitação ao ódio','ban'],['R-56','Importunação sexual','ban']
    ];
    const reasonWrap=document.createElement('div');
    reasonWrap.className='deliver-field';
    const reasonLabel=document.createElement('label');
    reasonLabel.textContent='Selecione uma categoria / motivo';
    const reasonInput=document.createElement('select');
    reasonInput.className='deliver-select';
    const reasonPlaceholder=document.createElement('option');
    reasonPlaceholder.value='';
    reasonPlaceholder.textContent='Selecione a base punitiva...';
    reasonInput.append(reasonPlaceholder);
    disciplinaryCategories.forEach(([code,description,measure])=>{
      const option=document.createElement('option');
      option.value=code+' — '+description+'|'+measure;
      option.textContent=code+' · '+description;
      reasonInput.append(option);
    });
    const actionPreview=document.createElement('div');
    actionPreview.className='deliver-field';
    actionPreview.hidden=true;
    const actionPreviewTitle=document.createElement('strong');
    actionPreviewTitle.textContent='O que acontecerá com o membro';
    const actionPreviewText=document.createElement('div');
    actionPreview.append(actionPreviewTitle,actionPreviewText);
    const updateActionPreview=()=>{
      const measure=reasonInput.value.split('|').pop();
      if(roleSelect)roleSelect.closest('.deliver-field').hidden=measure!=='rebaixar';
      actionPreview.hidden=!reasonInput.value;
      if(!reasonInput.value){actionPreviewText.textContent='';return;}
      if(measure==='rebaixar'){
        const selectedRole=roleSelect&&roleSelect.selectedOptions&&roleSelect.selectedOptions[0];
        actionPreviewText.textContent='A patente atual será substituída pela patente inferior selecionada. '+(roleSelect&&roleSelect.value?'Nova patente: '+selectedRole.textContent+'.':'Selecione a nova patente inferior para visualizar a alteração.');
      }else if(measure==='exilio'){
        actionPreviewText.textContent='O membro será removido do grupo Roblox Exército Brasileiro.';
      }else if(measure==='ban'){
        actionPreviewText.textContent='O membro será banido do grupo Roblox Exército Brasileiro e não poderá entrar novamente enquanto o banimento estiver ativo.';
      }else{
        actionPreviewText.textContent='';
      }
    };
    reasonInput.addEventListener('change',updateActionPreview);
    if(roleSelect)roleSelect.addEventListener('change',updateActionPreview);
    const reasonDetails=document.createElement('input');
    reasonDetails.className='deliver-input';
    reasonDetails.maxLength=160;
    reasonDetails.placeholder='Complemento (opcional): artigo, contexto ou observação';
    reasonWrap.append(reasonLabel,reasonInput,actionPreview,reasonDetails);
    const dateWrap=document.createElement('div');
    dateWrap.className='deliver-field';
    const dateLabel=document.createElement('label');
    dateLabel.textContent='Data e hora';
    const dateInput=document.createElement('input');
    dateInput.className='deliver-input';
    dateInput.readOnly=true;
    dateInput.setAttribute('aria-label','Data e hora do registro');
    const updateActionDate=()=>{dateInput.value=new Date().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});};
    updateActionDate();
    dateWrap.append(dateLabel,dateInput);
    const actions=document.createElement('div');
    actions.className='channel-action-row';
    const submit=document.createElement('button');
    submit.type='button';
    submit.className='channel-action';
    submit.textContent='Aplicar punição';
    const result=document.createElement('div');
    result.className='deliver-results';
    actions.append(submit);
    panel.append(reasonWrap,dateWrap,actions,result);
    section.append(panel);
    submit.addEventListener('click',async()=>{
      result.replaceChildren();
      const username=usernameInput.value.trim().replace(/^@/,'');
      const selectedUserId=usernameInput.dataset.robloxUserId||'';
      const selectedMeasure=reasonInput.value.split('|').pop();
      if(!username||!selectedUserId||(selectedMeasure==='rebaixar'&&roleSelect&&!roleSelect.value)){
        const error=document.createElement('div');
        error.className='deliver-result-item err';
        error.textContent='Pesquise e selecione um membro da lista'+(roleSelect?' e escolha a patente inferior.':'.');
        result.append(error);
        return;
      }
      if(!reasonInput.value){const error=document.createElement('div');error.className='deliver-result-item err';error.textContent='Selecione uma categoria do regulamento disciplinar.';result.append(error);return;}
      const confirmed=window.confirm('Confirma a medida disciplinar ('+selectedMeasure+') para @'+username+'?');
      if(!confirmed)return;
      submit.disabled=true;
      submit.textContent='Processando...';
      try{
        if(!reasonInput.value){
          const error=document.createElement('div');
          error.className='deliver-result-item err';
          error.textContent='Selecione uma categoria do regulamento disciplinar.';
          result.append(error);
          return;
        }
        const reason=reasonInput.value.split('|')[0]+(reasonDetails.value.trim()?' | '+reasonDetails.value.trim():'');
        const payload={username,userId:selectedUserId,reason,action:selectedMeasure};
        const response=await fetch('/api/roblox/membros/punir',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||'Não foi possível executar a ação.');
        const ok=document.createElement('div');
        ok.className='deliver-result-item ok';
        ok.textContent='✓ '+data.message;
        result.append(ok);
        usernameInput.value='';
        delete usernameInput.dataset.robloxUserId;
        selectedMember=null;
        memberInfo.replaceChildren();
        suggestions.replaceChildren();
        if(roleSelect)populateLowerRanks(0);
        if(roleSelect)roleSelect.closest('.deliver-field').hidden=true;
        reasonInput.value='';
        reasonDetails.value='';
        updateActionDate();
      }catch(error){
        const err=document.createElement('div');
        err.className='deliver-result-item err';
        err.textContent=error.message;
        result.append(err);
      }finally{
        submit.disabled=false;
        submit.textContent='Aplicar punição';
      }
    });
  }

  async function mountLogsUI(section){
    const panel=document.createElement('div');
    panel.className='deliver-panel';
    const actions=document.createElement('div');
    actions.className='channel-action-row';
    const filter=document.createElement('select');
    filter.className='channel-input';
    filter.setAttribute('aria-label','Filtrar tipo de registro');
    [['','Todas as atividades'],['ChangeRank','Alteração de patente'],['JoinGroup','Entrada no grupo'],['LeaveGroup','Saída do grupo'],['RemoveMember','Remoção de membro'],['BanMember','Banimento'],['UnbanMember','Remoção de banimento'],['AssignRole','Cargo atribuído'],['UnassignRole','Cargo removido'],['PostStatus','Aviso do grupo'],['ChangeOwner','Alteração de proprietário']].forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;filter.append(option)});
    const refresh=document.createElement('button');
    refresh.type='button';
    refresh.className='channel-action';
    refresh.textContent='Atualizar logs';
    const list=document.createElement('div');
    list.className='deliver-results';
    const status=document.createElement('p');
    status.className='channel-footnote';
    status.textContent='Carregando registros da auditoria oficial do grupo Roblox...';
    actions.append(filter,refresh);
    panel.append(actions,status,list);
    section.append(panel);
    let cursor=null;
    let loading=false;
    const labels={ChangeRank:'Alteração de patente',JoinGroup:'Entrada no grupo',LeaveGroup:'Saída do grupo',RemoveMember:'Membro removido',BanMember:'Membro banido',UnbanMember:'Banimento removido',AssignRole:'Cargo atribuído',UnassignRole:'Cargo removido',PostStatus:'Aviso do grupo publicado',ChangeOwner:'Proprietário alterado',SpendGroupFunds:'Gastos de fundos',UpdateRolesetRank:'Patente de cargo atualizada',UpdateRolesetData:'Dados de cargo atualizados',UpdateRoleSetPosition:'Posição de cargo atualizada',PublishAnnouncement:'Aviso publicado',DeleteAnnouncement:'Aviso removido'};
    function humanize(value){return String(value||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase())}
    function describe(value){
      if(value===null||value===undefined||value==='')return '';
      if(typeof value!=='object')return String(value);
      if(Array.isArray(value))return value.map(describe).filter(Boolean).join(', ');
      return Object.entries(value).map(([key,val])=>humanize(key)+': '+describe(val)).filter(item=>!item.endsWith(': ')).join(' · ');
    }
    function line(label,value){
      if(value===null||value===undefined||value==='')return null;
      const p=document.createElement('p');
      p.className='logs-detail-line';
      const strong=document.createElement('strong');
      strong.textContent=label+': ';
      const span=document.createElement('span');
      span.textContent=String(value);
      p.append(strong,span);
      return p;
    }
    async function loadLogs(reset){
      if(loading)return;
      loading=true;
      refresh.disabled=true;
      filter.disabled=true;
      refresh.textContent='Carregando...';
      if(reset){cursor=null;list.replaceChildren()}
      try{
        const query=new URLSearchParams({limit:'50',sortOrder:'Desc'});
        if(cursor)query.set('cursor',cursor);
        if(filter.value)query.set('actionType',filter.value);
        const response=await fetch('/api/roblox/logs?'+query.toString(),{headers:{Accept:'application/json'}});
        const data=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error(data.error||'Não foi possível carregar os logs. Verifique a permissão de auditoria da conta bot.');
        const entries=Array.isArray(data.data)?data.data:Array.isArray(data.auditLog)?data.auditLog:Array.isArray(data.results)?data.results:null;if(!entries)throw new Error('A Roblox retornou um formato de auditoria inesperado. Atualize a página ou tente novamente.');
        if(!entries.length&&reset){
          const empty=document.createElement('div');
          empty.className='deliver-result-item';
          empty.textContent='Nenhum registro encontrado para esse filtro.';
          list.append(empty);
        }
        entries.forEach(entry=>{
          const card=document.createElement('article');
          card.className='channel-info-card logs-entry';
          card.style.cssText='display:grid;gap:14px;padding:18px;border:1px solid #ffffff18;border-radius:16px;background:linear-gradient(145deg,#ffffff0b,#ffffff03);box-shadow:0 10px 26px #00000018';
          const action=String(entry.actionType||entry.action||'');
          const details=entry.description||entry.changeDescription||entry.details||entry.metadata||{};
          const data=details&&typeof details==='object'?details:{};
          const pick=(...values)=>values.find(value=>value!==undefined&&value!==null&&String(value).trim()!=='');
          const actorUser=entry.actor&&entry.actor.user;
          const actor=pick(actorUser&&(actorUser.username||actorUser.displayName||actorUser.name),entry.actor&&(entry.actor.username||entry.actor.name),entry.actorUser&&(entry.actorUser.username||entry.actorUser.name),entry.actorUserId,'Responsável não informado');
          const actorRole=entry.actor&&entry.actor.role&&(entry.actor.role.name||entry.actor.role.displayName)||entry.actorRole&&entry.actorRole.name;
          const targetUser=entry.user||entry.target||entry.affectedUser||entry.member||{};
          const target=pick(data.TargetName,data.targetName,targetUser.username,targetUser.displayName,targetUser.name,entry.targetUserName,entry.userId,entry.targetUserId,'Não informado');
          const oldRole=pick(data.OldRoleSetName,data.oldRoleSetName,data.oldRole,data.oldRoleName,
            ['LeaveGroup','RemoveMember','BanMember'].includes(action)?'Membro do grupo':'Não informado');
          const newRole=pick(data.NewRoleSetName,data.newRoleSetName,data.newRole,data.newRoleName,
            ['JoinGroup','UnbanMember'].includes(action)?'Membro do grupo':'Não informado');
          const reason=pick(data.reason,data.Reason,data.motive,data.Motivo,data.message,data.Message,'Não informado');
          const created=entry.created||entry.createdAt||entry.timestamp||entry.createTime||entry.createdOn||'';
          const dateInput=typeof created==='number'&&created<1000000000000?created*1000:created;
          const parsedDate=dateInput?new Date(dateInput):null;
          const date=parsedDate&&!Number.isNaN(parsedDate.getTime())?parsedDate.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'Data não informada';
          const header=document.createElement('div');
          header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';
          const title=document.createElement('strong');
          title.textContent=labels[action]||humanize(action)||'Atividade do grupo';
          title.style.cssText='font-size:15px;color:#f1f7f3;font-weight:900';
          const badge=document.createElement('span');
          badge.textContent='REGISTRO';
          badge.style.cssText='padding:5px 9px;border:1px solid #42f59b44;border-radius:999px;background:#42f59b12;color:#72e9a8;font-size:9px;font-weight:900;letter-spacing:1px';
          header.append(title,badge);
          const grid=document.createElement('div');
          grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px';
          const field=(label,value)=>{
            const item=document.createElement('div');
            item.style.cssText='min-width:0;padding:11px 12px;border:1px solid #ffffff12;border-radius:11px;background:#00000016';
            const caption=document.createElement('div');
            caption.textContent=label.toUpperCase();
            caption.style.cssText='margin-bottom:6px;color:#91a99a;font-size:9px;font-weight:900;letter-spacing:.9px';
            const content=document.createElement('div');
            content.textContent=String(value);
            content.style.cssText='color:#edf5ef;font-size:13px;font-weight:700;line-height:1.45;overflow-wrap:anywhere';
            item.append(caption,content);
            grid.append(item);
          };
          field('Responsável',actor+(actorRole?' ('+actorRole+')':''));
          field('Membro',target);
          field('Antiga função',oldRole);
          field('Nova função',newRole);
          field('Motivo informado',reason);
          const footer=document.createElement('div');
          footer.textContent='◷  '+date;
          footer.style.cssText='padding-top:10px;border-top:1px solid #ffffff12;color:#9eb2a5;font-size:11px;font-weight:700';
          card.append(header,grid,footer);
          list.append(card);
        });
        cursor=data.nextPageCursor||data.nextCursor||null;
        status.textContent='Registros carregados nesta página: '+entries.length+'. '+(cursor?'Existem mais registros.':'Fim dos registros disponíveis.');
        const previous=panel.querySelector('.logs-more');
        if(previous)previous.remove();
        if(cursor){
          const more=document.createElement('button');
          more.type='button';
          more.className='channel-action secondary logs-more';
          more.textContent='Carregar mais registros';
          more.addEventListener('click',()=>loadLogs(false));
          actions.append(more);
        }
      }catch(error){
        status.textContent=error.message;
        if(reset&&!list.children.length){const failed=document.createElement('div');failed.className='deliver-result-item err';failed.textContent=error.message;list.append(failed)}
      }finally{
        loading=false;
        refresh.disabled=false;
        filter.disabled=false;
        refresh.textContent='Atualizar logs';
      }
    }
    refresh.addEventListener('click',()=>loadLogs(true));
    filter.addEventListener('change',()=>loadLogs(true));
    await loadLogs(true);
  }

  function renderChannel(key){const page=pages[key];if(!page)return;saveInicio();setActive(key);dashboard.replaceChildren();const heading=document.createElement('h1');heading.className='page-title';const icon=document.createElement('span');icon.className='home-icon';icon.textContent=page.icon;heading.append(icon,document.createTextNode(page.title));const underline=document.createElement('div');underline.className='underline';const section=document.createElement('section');section.className='channel-page';const eyebrow=document.createElement('p');eyebrow.className='channel-eyebrow';eyebrow.textContent=page.category;const title=document.createElement('h2');title.textContent=page.title;section.append(eyebrow,title);if(!page.deliver&&!page.memberAction){const intro=document.createElement('p');intro.className='channel-page-intro';intro.textContent=page.intro;section.append(intro);const grid=document.createElement('div');grid.className='channel-info-grid';page.cards.forEach(item=>grid.append(card(item[0],item[1])));section.append(grid)}
    if(page.deliver){mountDeliverUI(section)}
    if(page.memberAction){mountMemberActionUI(section,page.memberAction)}
    if(page.logs){mountLogsUI(section)}
    if(page.rules){const docs=[{name:'Regras Gerais',description:'Princípios e conduta dos integrantes',url:'https://docs.google.com/document/d/1t1sc1MhtWPk0JshnKp77r7xgGs5CNdW6Ya38fL6viL8/preview'},{name:'Normas e Procedimentos',description:'Orientações e procedimentos oficiais',url:'https://docs.google.com/document/d/1Ab22KKMeZf_mpGNEM2L9RTGLKSuReiIi0PirTZ3ltug/preview'}];const shell=document.createElement('div');shell.className='rules-document-shell';const header=document.createElement('div');header.className='rules-document-header';const heading=document.createElement('div');heading.className='rules-document-heading';const headingTitle=document.createElement('strong');headingTitle.textContent='Documentos oficiais';const headingText=document.createElement('span');headingText.textContent='Selecione um documento para consultar.';heading.append(headingTitle,headingText);const darkButton=document.createElement('button');darkButton.type='button';darkButton.className='rules-theme-toggle';darkButton.setAttribute('aria-pressed','false');darkButton.textContent='☾ Modo escuro';header.append(heading,darkButton);const tabs=document.createElement('div');tabs.className='rules-document-tabs';const wrap=document.createElement('div');wrap.className='rules-document-frame-wrap';const frame=document.createElement('iframe');frame.className='rules-document-frame';frame.title=docs[0].name;frame.loading='lazy';frame.src=docs[0].url;let darkMode=false;darkButton.textContent='☾ Modo escuro';darkButton.addEventListener('click',()=>{darkMode=!darkMode;frame.classList.toggle('dark-mode',darkMode);wrap.classList.toggle('dark-mode',darkMode);darkButton.classList.toggle('active',darkMode);darkButton.setAttribute('aria-pressed',String(darkMode));darkButton.textContent=darkMode?'☀ Modo claro':'☾ Modo escuro'});docs.forEach((doc,index)=>{const tab=document.createElement('button');tab.type='button';tab.className='rules-document-tab'+(index===0?' active':'');const name=document.createElement('strong');name.textContent=doc.name;const description=document.createElement('span');description.textContent=doc.description;tab.append(name,description);tab.addEventListener('click',()=>{tabs.querySelectorAll('.rules-document-tab').forEach(item=>item.classList.remove('active'));tab.classList.add('active');frame.title=doc.name;frame.src=doc.url});tabs.append(tab)});wrap.append(frame);shell.append(header,tabs,wrap);section.append(shell)}
    if(page.action){const row=document.createElement('div');row.className='channel-action-row';const action=document.createElement('button');action.type='button';action.className='channel-action';action.textContent=page.action;action.addEventListener('click',()=>window.open(page.url,'_blank','noopener,noreferrer'));row.append(action);section.append(row)}
    if(page.note){const note=document.createElement('div');note.className='channel-footnote';note.textContent=page.note;section.append(note)}dashboard.append(heading,underline,section)}

  nav.className='channel-nav';nav.replaceChildren();
  groups.forEach(group=>{const section=document.createElement('section');section.className='channel-category';const toggle=document.createElement('button');toggle.type='button';toggle.className='category-toggle';toggle.setAttribute('aria-expanded','true');const label=document.createElement('span');label.textContent=group.title;const chevron=document.createElement('span');chevron.className='category-chevron';chevron.textContent='▾';toggle.append(label,chevron);const list=document.createElement('div');list.className='channel-list';toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));list.hidden=open});group.channels.forEach(channel=>{const link=document.createElement('a');link.className='channel-link';link.href='#';link.dataset.channel=channel.key;link.href='/'+channel.key;link.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(['inicio','hierarquia','termos','privacidade'].includes(channel.key)){location.assign('/'+channel.key);return}history.pushState({channel:channel.key},'', '/'+channel.key);renderChannel(channel.key)});const icon=document.createElement('span');icon.className='channel-icon';icon.textContent=channel.icon;icon.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=channel.name;link.append(icon,name);list.append(link)});section.append(toggle,list);nav.append(section)});

  const initialChannel=location.pathname.slice(1);
  if(pages[initialChannel]) renderChannel(initialChannel);
  else setActive(location.pathname==='/hierarquia'?'hierarquia':'inicio');

  window.addEventListener('popstate',()=>{
    const channel=location.pathname.slice(1);
    if(pages[channel]) renderChannel(channel);
    else location.reload();
  });
})();
</script>`;

function oauthErrorPage(title, message) {
  return `<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101713"><title>${title} | Quartel Geral</title>${publicNavigationStyles}<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;color:#edf5f0;background:#101713;font:16px Arial,sans-serif}main.wrap{flex:1;display:grid;place-items:center;padding:24px}.card{width:min(560px,100%);padding:32px;border:1px solid #42f59b55;border-radius:20px;background:linear-gradient(135deg,#18251e,#111815);box-shadow:0 24px 80px #0006}h1{margin:0 0 12px;font-size:28px}p{color:#bdc9c1;line-height:1.7}.button{display:inline-block;margin-top:12px;padding:13px 18px;border-radius:11px;color:#07130c;background:#42f59b;font-weight:800;text-decoration:none}</style></head><body>${publicNavigation}<main class="wrap"><div class="card"><h1>${title}</h1><p>${message}</p><a class="button" href="/entrar-roblox">Voltar ao login</a></div></main></body></html>`;
}

function legalLayout(title, body) {
  return `<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101713"><title>${title} | Bielzinho</title>${publicNavigationStyles}<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;color:#edf5f0;background:#101713;font:16px Arial,Helvetica,sans-serif}.shell{width:min(860px,calc(100% - 32px));margin:40px auto;padding:32px;border:1px solid #42f59b55;border-radius:20px;background:linear-gradient(135deg,#18251e,#111815);box-shadow:0 24px 80px #0006}.legal-back{display:inline-flex;align-items:center;gap:8px;margin:0 0 22px;padding:9px 13px;border:1px solid #ffffff22;border-radius:10px;color:#dce9e0;background:#ffffff08;font-size:13px;font-weight:800;text-decoration:none}.legal-back:hover{border-color:#42f59b;color:#42f59b}.brand{display:flex;align-items:center;gap:12px;margin-bottom:22px;color:#42f59b;font-size:12px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.brand-mark{display:grid;width:42px;height:42px;place-items:center;border:1px solid #42f59b;border-radius:12px;color:#42f59b;font-size:17px;letter-spacing:0}h1{margin:0 0 8px;font-size:38px}h2{margin:28px 0 10px;font-size:20px}.updated{margin:0 0 24px;color:#95a69d;font-size:13px}p,li{color:#c4d0c8;line-height:1.75}a{color:#42f59b}.box{padding:16px;border-left:3px solid #42f59b;border-radius:8px;background:#ffffff08}@media(max-width:600px){.shell{margin:16px auto;padding:22px}h1{font-size:30px}}</style></head><body>${publicNavigation}<main class="shell"><a class="legal-back" href="/" onclick="if(history.length>1){event.preventDefault();history.back()}">← Voltar</a><div class="brand"><span class="brand-mark">EB</span><span>Bielzinho · Portal Oficial</span></div>${body}</main>${publicFooter}</body></html>`;
}


app.get("/api/roblox/hierarquia", async (_req, res) => {
  try {
    res.set("Cache-Control", "public, max-age=60");
    const roles = await getGroupRoles();
    const sections = HIERARCHY_SECTIONS.map((section) => ({
      title: section.title,
      color: section.color,
      roles: section.ranks.slice().sort((a, b) => b - a).map((rank) => {
        const role = roles.find((item) => item.rank === rank);
        return role || { id: null, name: "Cargo não encontrado no grupo", rank, memberCount: 0 };
      }),
    }));
    res.json({ sections });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível carregar a hierarquia." });
  }
});

app.get("/api/roblox/membros/buscar", requireAuth, requireActionRank(9, "pesquisar membros"), rateLimit("member-search", 40, 60 * 1000), async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim().replace(/^@/, "").slice(0, 30) : "";
  if (query.length < 2) return res.json({ members: [] });
  try {
    if (!process.env.ROBLOX_BOT_COOKIE) return res.status(503).json({ error: "Pesquisa indisponível: ROBLOX_BOT_COOKIE não está configurado no Render." });

    const members = [];
    let searchFailure = null;
    const endpoint = new URL("https://groups.roblox.com/v2/groups/" + ROBLOX_GROUP_ID + "/users/search");
    endpoint.searchParams.set("query", query);
    endpoint.searchParams.set("limit", "50");
    endpoint.searchParams.set("includeRoles", "true");

    try {
      const result = await robloxBotRequest("GET", endpoint.toString());
      const rows = Array.isArray(result.data) ? result.data : [];
      for (const item of rows) {
        const user = item.user || item;
        const role = item.role || (Array.isArray(item.roles) ? item.roles[0] : null) || {};
        const userId = String(user.userId || user.id || item.userId || item.id || "");
        const username = String(user.username || user.name || item.username || item.name || "");
        const displayName = String(user.displayName || item.displayName || username);
        if (/^\d+$/.test(userId) && /^[A-Za-z0-9_]{3,20}$/.test(username)) {
          members.push({ userId, username, displayName, roleName: String(role.name || ""), roleRank: Number(role.rank) || 0 });
        }
      }
    } catch (error) {
      searchFailure = error.message || "A pesquisa de membros do grupo falhou.";
      console.warn("Falha na pesquisa de membros do grupo Roblox:", searchFailure);
    }

    if (/^[A-Za-z0-9_]{3,20}$/.test(query) && !members.some((member) => member.username.toLowerCase() === query.toLowerCase())) {
      const lookup = await fetch("https://users.roblox.com/v1/usernames/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames: [query], excludeBannedUsers: true }),
        signal: AbortSignal.timeout(10000),
      });
      if (!lookup.ok) {
        if (!members.length) return res.status(502).json({ error: "A Roblox não conseguiu consultar esse nick agora (HTTP " + lookup.status + "). Tente novamente." });
      } else {
        const lookupData = await lookup.json();
        const user = Array.isArray(lookupData.data) ? lookupData.data[0] : null;
        if (user && user.id && user.name) {
          const membership = await getGroupMembership(user.id, user.name);
          if (membership.lookupFailed && !members.length) {
            return res.status(502).json({ error: "Encontrei o usuário @" + user.name + ", mas a Roblox não permitiu confirmar se ele está no grupo. Verifique se a conta de integração do Render está no grupo e se a lista de membros pode ser consultada." });
          }
          if (membership.isGroupMember) {
            members.push({
              userId: String(user.id),
              username: String(user.name),
              displayName: String(user.displayName || user.name),
              roleName: String(membership.roleName || ""),
              roleRank: Number(membership.roleRank) || 0
            });
          }
        }
      }
    }

    const uniqueMembers = Array.from(new Map(members.map((member) => [member.userId, member])).values());
    if (!uniqueMembers.length && searchFailure) {
      return res.status(502).json({ error: "A pesquisa de membros do grupo falhou: " + searchFailure + ". Confira a conta de integração Roblox configurada no Render." });
    }
    return res.json({ members: uniqueMembers });
  } catch (error) {
    console.error("Erro na rota de pesquisa de membros:", error);
    return res.status(502).json({ error: error.message || "Não foi possível pesquisar os membros do grupo." });
  }
});

app.get("/api/roblox/membros/:username/patente-atual", requireAuth, requirePatentePermission, async (req, res) => {
  const username = String(req.params.username || "").trim().replace(/^@/, "");
  const selectedUserId = typeof req.query.userId === "string" ? req.query.userId : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Nick Roblox inválido." });
  if (selectedUserId && !/^\d{1,20}$/.test(selectedUserId)) return res.status(400).json({ error: "ID de usuário Roblox inválido." });
  try {
    const user = await getRobloxUser(username);
    if (user && selectedUserId && String(user.id) !== selectedUserId) return res.status(400).json({ error: "O jogador selecionado mudou. Escolha o membro novamente." });
    if (!user) return res.status(404).json({ error: "Usuário não encontrado no Roblox." });
    const membership = await getGroupMembership(user.id, user.name);
    if (!membership.isGroupMember) return res.status(400).json({ error: "Este militar não faz parte do grupo." });
    const roles = await getGroupRoles();
    const currentRole = roles.find((role) => role.rank === Number(membership.roleRank));
    const nextRole = roles.find((role) => role.rank === Number(membership.roleRank) + 1);
    if (!nextRole || nextRole.rank >= 255) return res.status(400).json({ error: "Não existe uma próxima patente disponível para este militar." });
    if (!req.actorMembership || nextRole.rank >= req.actorMembership.roleRank) return res.status(403).json({ error: "Você só pode entregar patentes inferiores ao seu próprio Rank." });
    return res.json({
      userId: String(user.id),
      username: user.name,
      currentRank: Number(membership.roleRank),
      currentRole: currentRole ? currentRole.name : (membership.roleName || "Patente atual"),
      nextRank: Number(nextRole.rank),
      nextRoleId: Number(nextRole.id),
      nextRole: nextRole.name
    });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Não foi possível consultar a patente atual." });
  }
});

app.post("/api/roblox/patentes/entregar", requireAuth, requirePatentePermission, async (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim().replace(/^@/, "") : "";
  const selectedUserId = typeof req.body.userId === "string" ? req.body.userId : "";
  const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 160) : "";
  const executor = req.robloxSession.username;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Nick Roblox inválido." });
  if (!reason) return res.status(400).json({ error: "Informe o motivo da promoção." });
  try {
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado no Roblox." });
    if (selectedUserId && (!/^\d{1,20}$/.test(selectedUserId) || String(user.id) !== selectedUserId)) return res.status(400).json({ error: "O jogador selecionado não corresponde ao nick informado." });
    const membership = await getGroupMembership(user.id, user.name);
    if (!membership.isGroupMember) return res.status(400).json({ error: "Este militar não faz parte do grupo." });
    const roles = await getGroupRoles();
    const targetRole = roles.find((role) => role.rank === Number(membership.roleRank) + 1);
    if (!targetRole || targetRole.rank >= 255) return res.status(400).json({ error: "Não existe uma próxima patente disponível para este militar." });
    if (!req.actorMembership || targetRole.rank >= req.actorMembership.roleRank) return res.status(403).json({ error: "Você só pode entregar patentes inferiores ao seu próprio Rank." });
    await setRobloxGroupRole(user.id, targetRole.id);
    await syncLinkedDiscordAccountAfterRankChange(user.id);
    await recordRobloxSiteAction(req, user, "ChangeRank", { oldRole: membership.roleName || "Sem patente", newRole: targetRole.name, reason });

    if (false && discordBot && discordBot.isReady() && process.env.DISCORD_LOG_CHANNEL_ID) {
      try {
        const channel = await discordBot.channels.fetch(process.env.DISCORD_LOG_CHANNEL_ID);
        if (channel && channel.isTextBased()) {
          const embed = new EmbedBuilder()
            .setColor(0x42f59b)
            .setTitle("Entrega de Patente Realizada")
            .setDescription("• **" + user.name + "**: " + (membership.roleName || "Sem patente") + " ➔ " + targetRole.name)
            .addFields(
              { name: "Responsável", value: executor, inline: true },
              { name: "Motivo", value: reason, inline: true }
            )
            .setTimestamp();
          await channel.send({ embeds: [embed] });
        }
      } catch (err) {
        console.error("Erro ao enviar log de patente no Discord:", err.message);
      }
    }
    return res.json({ success: true, username: user.name, oldRole: membership.roleName || "Sem patente", newRole: targetRole.name, newRank: targetRole.rank });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Não foi possível entregar a patente." });
  }
});

app.get("/api/roblox/painel/permissao", requireAuth, requirePanelPermission, (req, res) => {
  return res.json({ allowed: true, rank: req.actorMembership.roleRank });
});

app.post("/api/roblox/patentes/painel", requireAuth, requirePanelPermission, async (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim().replace(/^@/, "") : "";
  const selectedUserId = typeof req.body.userId === "string" ? req.body.userId : "";
  const targetRoleId = Number(req.body.roleId);
  const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 160) : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Nick Roblox inválido." });
  if (!reason) return res.status(400).json({ error: "Informe o motivo da alteração." });
  if (selectedUserId && !/^[0-9]{1,20}$/.test(selectedUserId)) return res.status(400).json({ error: "Seleção de jogador inválida." });
  try {
    const roles = await getGroupRoles();
    const targetRole = roles.find((role) => role.id === targetRoleId && role.rank > 0 && role.rank < 255);
    if (!targetRole) return res.status(400).json({ error: "Selecione um cargo válido do grupo." });
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado no Roblox." });
    if (selectedUserId && String(user.id) !== selectedUserId) return res.status(400).json({ error: "O jogador selecionado não corresponde ao nick informado." });
    const membership = await getGroupMembership(user.id, user.name);
    if (!membership.isGroupMember) return res.status(400).json({ error: "Este jogador não está no grupo do Exército Brasileiro." });
    await setRobloxGroupRole(user.id, targetRole.id);
    await syncLinkedDiscordAccountAfterRankChange(user.id);
    await recordRobloxSiteAction(req, user, "ChangeRank", { oldRole: membership.roleName || "Sem patente", newRole: targetRole.name, reason });
    if (false && discordBot && discordBot.isReady() && process.env.DISCORD_LOG_CHANNEL_ID) {
      try {
        const channel = await discordBot.channels.fetch(process.env.DISCORD_LOG_CHANNEL_ID);
        if (channel && channel.isTextBased()) {
          const embed = new EmbedBuilder()
            .setColor(0x42f59b)
            .setTitle("Alteração de Cargo pelo Painel")
            .setDescription("• **" + user.name + "**: " + (membership.roleName || "Sem patente") + " ➔ " + targetRole.name)
            .addFields(
              { name: "Responsável", value: req.robloxSession.username, inline: true },
              { name: "Motivo", value: reason, inline: true }
            )
            .setTimestamp();
          await channel.send({ embeds: [embed] });
        }
      } catch (err) {
        console.error("Erro ao enviar log do Painel no Discord:", err.message);
      }
    }
    return res.json({ success: true, username: user.name, oldRole: membership.roleName || "Sem patente", newRole: targetRole.name });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Não foi possível alterar o cargo." });
  }
});

app.get("/api/roblox/revogacao/permissao", requireAuth, async (req, res) => {
  try {
    const membership = await getGroupMembership(req.robloxSession.userId, req.robloxSession.username);
    return res.json({ allowed: !!membership.isGroupMember && REVOCATION_AUTHORIZED_RANKS.has(Number(membership.roleRank)), rank: membership.roleRank });
  } catch (_error) {
    return res.status(502).json({ error: "Não foi possível validar seu cargo no grupo Roblox." });
  }
});

app.post("/api/roblox/patentes/revogar", requireAuth, requireRevocationPermission, async (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim().replace(/^@/, "") : "";
  const selectedUserId = typeof req.body.userId === "string" ? req.body.userId : "";
  const targetRoleId = Number(req.body.roleId);
  const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 160) : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Nick Roblox inválido." });
  if (!reason) return res.status(400).json({ error: "Informe o motivo da revogação." });
  try {
    const roles = await getGroupRoles();
    const targetRole = roles.find((role) => role.id === targetRoleId);
    if (!targetRole || targetRole.rank < 1 || targetRole.rank > 15) return res.status(400).json({ error: "A patente de destino deve estar entre os Ranks 1 e 15." });
    if (!req.actorMembership || targetRole.rank >= req.actorMembership.roleRank) return res.status(403).json({ error: "Você não pode atribuir uma patente igual ou superior ao seu próprio Rank." });
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado no Roblox." });
    const membership = await getGroupMembership(user.id, user.name);
    if (!membership.isGroupMember) return res.status(400).json({ error: "Este jogador não está no grupo do Exército Brasileiro." });
    await setRobloxGroupRole(user.id, targetRole.id);
    await syncLinkedDiscordAccountAfterRankChange(user.id);
    await recordRobloxSiteAction(req, user, "ChangeRank", { oldRole: membership.roleName || "Sem patente", newRole: targetRole.name, reason });
    if (false && discordBot && discordBot.isReady() && process.env.DISCORD_LOG_CHANNEL_ID) {
      try {
        const channel = await discordBot.channels.fetch(process.env.DISCORD_LOG_CHANNEL_ID);
        if (channel && channel.isTextBased()) {
          const embed = new EmbedBuilder()
            .setColor(0xe0a33a)
            .setTitle("Revogação de Patente Realizada")
            .setDescription("• **" + user.name + "**: " + (membership.roleName || "Sem patente") + " ➔ " + targetRole.name)
            .addFields(
              { name: "Responsável", value: req.robloxSession.username, inline: true },
              { name: "Motivo", value: reason, inline: true }
            )
            .setTimestamp();
          await channel.send({ embeds: [embed] });
        }
      } catch (err) {
        console.error("Erro ao enviar log de revogação no Discord:", err.message);
      }
    }
    return res.json({ success: true, username: user.name, oldRole: membership.roleName || "Sem patente", newRole: targetRole.name });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Não foi possível concluir a revogação." });
  }
});

app.get("/api/roblox/logs", requireAuth, requireActionRank(9, "consultar os logs"), async (req, res) => {
  try {
    if (!process.env.ROBLOX_BOT_COOKIE) return res.status(503).json({ error: "ROBLOX_BOT_COOKIE não configurado no servidor." });
    const endpoint = new URL("https://groups.roblox.com/v1/groups/" + ROBLOX_GROUP_ID + "/audit-log");
    const limit = ["10", "25", "50", "100"].includes(String(req.query.limit)) ? String(req.query.limit) : "50";
    endpoint.searchParams.set("limit", limit);
    endpoint.searchParams.set("sortOrder", req.query.sortOrder === "Asc" ? "Asc" : "Desc");
    if (typeof req.query.cursor === "string" && req.query.cursor.length < 2000) endpoint.searchParams.set("cursor", req.query.cursor);
    if (typeof req.query.actionType === "string" && req.query.actionType.length < 80) endpoint.searchParams.set("actionType", req.query.actionType);
    const data = await robloxBotRequest("GET", endpoint.toString());
    res.set("Cache-Control", "no-store");
    return res.json(data);
  } catch (error) {
    return res.status(502).json({ error: error.message || "Não foi possível consultar a auditoria do grupo. Verifique a permissão View audit logs da conta bot." });
  }
});

app.post("/api/roblox/membros/punir", requireAuth, requireActionRank(12, "aplicar punições"), async (req, res) => {
  return processMemberAction(req,res,"punir");
});

app.post("/api/roblox/patentes/rebaixar", requireAuth, requireActionRank(12, "rebaixar membros"), async (req, res) => {
  return processMemberAction(req, res, "rebaixar");
});

app.post("/api/roblox/membros/exilar", requireAuth, requireActionRank(12, "exilar membros"), async (req, res) => {
  return processMemberAction(req, res, "exilio");
});

app.post("/api/roblox/membros/banir", requireAuth, requireActionRank(17, "banir membros"), async (req, res) => {
  return processMemberAction(req, res, "ban");
});

app.post("/api/roblox/bio/iniciar", rateLimit("bio-iniciar", 8, 10 * 60 * 1000), async (req, res) => {
  const rawUsername = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const username = rawUsername.startsWith("@") ? rawUsername.slice(1) : rawUsername;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Informe um nome de usuário Roblox válido (3 a 20 caracteres)." });
  try {
    const user = await getRobloxUser(username);
    if (!user) return res.status(404).json({ error: "Não encontramos esse nome de usuário Roblox." });
    const code = createBioCode();
    pendingBioCodes.set(String(user.id), { code, avatarUrl: user.avatarUrl, expiresAt: Date.now() + 10 * 60 * 1000 });
    res.json({ userId: user.id, username: user.name, avatarUrl: user.avatarUrl, code, expiresInMinutes: 10 });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível consultar a Roblox." });
  }
});

app.post("/api/roblox/bio/verificar", rateLimit("bio-verificar", 12, 10 * 60 * 1000), async (req, res) => {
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
    const group = await getGroupMembership(userId, profile.name);
    pendingBioCodes.delete(userId);
    const account = { userId, username: profile.name, avatarUrl: pending.avatarUrl, ...group, verifiedWith: "bio" };
    await recordLoginConfirmation(account, "Bio Roblox");
    setSessionCookie(req, res, account);
    res.json({ success: true, userId, username: profile.name, avatarUrl: pending.avatarUrl, ...group, message: "Bio verificada com sucesso!" });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível verificar a bio." });
  }
});


function getWebhookChannelId(value) {
  const channelId = String(value || "").trim();
  return /^\d{17,20}$/.test(channelId) ? channelId : null;
}
function getHttpsUrl(value, label) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  let parsed;
  try { parsed = new URL(raw); } catch (_error) { throw new Error("Informe uma URL válida para " + label + "."); }
  if (parsed.protocol !== "https:") throw new Error("A URL de " + label + " precisa usar HTTPS.");
  return parsed.href;
}

app.get("/api/painel/sincronizacao", requireAuth, requireRoleManagerOwner, async (req, res) => {
  try {
    await requireDatabase();
    const guildId = String(req.query.guildId || "");
    const { guild, botMember } = await getManageableDiscordGuild(guildId);
    const robloxRoles = await getGroupRoles();
    const mappingsResult = await databasePool.query("SELECT roblox_role_id, discord_role_ids FROM discord_rank_role_mappings WHERE guild_id = $1", [guildId]);
    const mappings = Object.fromEntries(mappingsResult.rows.map(row => [String(row.roblox_role_id), Array.isArray(row.discord_role_ids) ? row.discord_role_ids.map(String) : []]));
    const discordRoles = guild.roles.cache.filter(role => isRoleBelowBot(role, botMember)).sort((a, b) => b.position - a.position).map(role => ({ id: role.id, name: role.name, color: role.hexColor, position: role.position }));
    res.set("Cache-Control", "no-store");
    res.json({ robloxRoles, discordRoles, mappings, guild: { id: guild.id, name: guild.name } });
  } catch (error) {
    res.status(400).json({ error: error.message || "Não foi possível carregar a configuração de sincronização." });
  }
});

app.put("/api/painel/sincronizacao", requireAuth, requireRoleManagerOwner, rateLimit("rank-role-mapping-save", 20, 60000), async (req, res) => {
  try {
    await requireDatabase();
    const guildId = String(req.body?.guildId || "");
    const { guild, botMember } = await getManageableDiscordGuild(guildId);
    const robloxRoles = await getGroupRoles();
    const validRobloxIds = new Set(robloxRoles.map(role => String(role.id)));
    const mappings = req.body?.mappings;
    if (!mappings || typeof mappings !== "object" || Array.isArray(mappings)) return res.status(400).json({ error: "Envie as associações das funções Roblox." });
    const discordRoleIds = new Set(guild.roles.cache.filter(role => isRoleBelowBot(role, botMember)).map(role => role.id));
    for (const [robloxRoleId, selected] of Object.entries(mappings)) {
      if (!validRobloxIds.has(String(robloxRoleId))) return res.status(400).json({ error: "Foi enviada uma função Roblox inválida." });
      if (!Array.isArray(selected) || selected.length > 50) return res.status(400).json({ error: "A lista de cargos Discord é inválida." });
      if ([...new Set(selected.map(String))].some(id => !discordRoleIds.has(id))) return res.status(400).json({ error: "Só é possível associar cargos Discord abaixo do cargo mais alto do bot." });
    }
    const dbClient = await databasePool.connect();
    await dbClient.query("BEGIN");
    try {
      for (const role of robloxRoles) {
        const ids = Array.isArray(mappings[String(role.id)]) ? [...new Set(mappings[String(role.id)].map(String))] : [];
        for (const id of ids) {
          await dbClient.query("INSERT INTO discord_rank_managed_roles (guild_id, discord_role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [guild.id, id]);
        }
        if (ids.length) {
          await dbClient.query("INSERT INTO discord_rank_role_mappings (guild_id, roblox_role_id, roblox_role_name, discord_role_ids, updated_at) VALUES ($1, $2, $3, $4::jsonb, NOW()) ON CONFLICT (guild_id, roblox_role_id) DO UPDATE SET roblox_role_name = EXCLUDED.roblox_role_name, discord_role_ids = EXCLUDED.discord_role_ids, updated_at = NOW()", [guild.id, String(role.id), role.name, JSON.stringify(ids)]);
        } else {
          await dbClient.query("DELETE FROM discord_rank_role_mappings WHERE guild_id = $1 AND roblox_role_id = $2", [guild.id, String(role.id)]);
        }
      }
      await dbClient.query("COMMIT");
    } catch (error) {
      await dbClient.query("ROLLBACK");
      throw error;
    } finally {
      dbClient.release();
    }
    res.json({ success: true, message: "Associações salvas." });
  } catch (error) {
    res.status(400).json({ error: error.message || "Não foi possível salvar as associações." });
  }
});

app.get("/api/painel/cargos/servidores", requireAuth, requireRoleManagerOwner, async (_req, res) => {
  try {
    if (!discordBot || !discordBot.isReady()) return res.status(503).json({ error: "O bot Discord está offline." });
    const servers = [];
    for (const cachedGuild of discordBot.guilds.cache.values()) {
      try {
        const { guild, botMember } = await getManageableDiscordGuild(cachedGuild.id);
        servers.push({ id: guild.id, name: guild.name, botRole: botMember.roles.highest.name });
      } catch (_error) {}
    }
    res.set("Cache-Control", "no-store");
    res.json({ servers });
  } catch (error) {
    res.status(502).json({ error: error.message || "Não foi possível carregar os servidores." });
  }
});

app.get("/api/painel/cargos", requireAuth, requireRoleManagerOwner, async (req, res) => {
  try {
    const { guild, botMember } = await getManageableDiscordGuild(req.query.guildId);
    const roles = guild.roles.cache
      .filter(role => isRoleBelowBot(role, botMember))
      .sort((a, b) => b.position - a.position)
      .map(role => ({
        id: role.id,
        name: role.name,
        color: role.hexColor,
        position: role.position,
        permissions: ROLE_MANAGER_PERMISSION_OPTIONS
          .filter(([key]) => role.permissions.has(PermissionsBitField.Flags[key]))
          .map(([key]) => key)
      }));
    res.set("Cache-Control", "no-store");
    res.json({
      guild: { id: guild.id, name: guild.name },
      botRole: botMember.roles.highest.name,
      maxPosition: Math.max(1, botMember.roles.highest.position - 1),
      permissionOptions: ROLE_MANAGER_PERMISSION_OPTIONS.map(([key, label]) => ({ key, label })),
      roles
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Não foi possível carregar os cargos." });
  }
});




app.post("/api/painel/cargos", requireAuth, requireRoleManagerOwner, rateLimit("role-manager-create", 15, 60000), async (req, res) => {
  try {
    const { guild, botMember } = await getManageableDiscordGuild(req.body?.guildId);
    const name = String(req.body?.name || "").trim();
    const color = String(req.body?.color || "#000000");
    if (!name || name.length > 100) return res.status(400).json({ error: "O nome deve ter entre 1 e 100 caracteres." });
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return res.status(400).json({ error: "Escolha uma cor hexadecimal válida." });
    const role = await guild.roles.create({
      name,
      color,
      permissions: getRoleManagerPermissions(req.body?.permissions),
      reason: "Cargo criado pelo gerenciador exclusivo do portal Roblox"
    });
    if (role.position >= botMember.roles.highest.position) {
      await role.setPosition(Math.max(1, botMember.roles.highest.position - 1));
    }
    res.json({ success: true, role: { id: role.id, name: role.name } });
  } catch (error) {
    res.status(400).json({ error: error.message || "Não foi possível criar o cargo." });
  }
});

app.patch("/api/painel/cargos/:roleId", requireAuth, requireRoleManagerOwner, rateLimit("role-manager-edit", 30, 60000), async (req, res) => {
  try {
    const { guild, botMember } = await getManageableDiscordGuild(req.body?.guildId);
    const role = await guild.roles.fetch(String(req.params.roleId));
    if (!isRoleBelowBot(role, botMember)) return res.status(403).json({ error: "O bot só pode editar cargos que estejam abaixo do seu cargo mais alto." });
    const name = String(req.body?.name || "").trim();
    const color = String(req.body?.color || "#000000");
    if (!name || name.length > 100) return res.status(400).json({ error: "O nome deve ter entre 1 e 100 caracteres." });
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return res.status(400).json({ error: "Escolha uma cor hexadecimal válida." });
    let requestedPosition = null;
    if (req.body?.position !== undefined) {
      requestedPosition = Number(req.body.position);
      const maximum = Math.max(1, botMember.roles.highest.position - 1);
      if (!Number.isInteger(requestedPosition) || requestedPosition < 1 || requestedPosition > maximum) {
        return res.status(400).json({ error: "A posição precisa ficar abaixo do cargo mais alto do bot." });
      }
    }
    await role.edit({
      name,
      color,
      permissions: getRoleManagerPermissions(req.body?.permissions),
      reason: "Cargo atualizado pelo gerenciador exclusivo do portal Roblox"
    });
    if (requestedPosition !== null) await role.setPosition(requestedPosition);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message || "Não foi possível atualizar o cargo." });
  }
});

app.delete("/api/painel/cargos/:roleId", requireAuth, requireRoleManagerOwner, rateLimit("role-manager-delete", 10, 60000), async (req, res) => {
  try {
    const { guild, botMember } = await getManageableDiscordGuild(req.query.guildId);
    const role = await guild.roles.fetch(String(req.params.roleId));
    if (!isRoleBelowBot(role, botMember)) return res.status(403).json({ error: "O bot só pode excluir cargos que estejam abaixo do seu cargo mais alto." });
    await role.delete("Cargo excluído pelo gerenciador exclusivo do portal Roblox");
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message || "Não foi possível excluir o cargo." });
  }
});


app.get("/api/discord/vinculo", requireAuth, async (req, res) => {
  try {
    await requireDatabase();
    const result = await databasePool.query(
      "SELECT discord_username FROM discord_links WHERE roblox_user_id = $1",
      [String(req.robloxSession.userId)]
    );
    res.set("Cache-Control", "no-store");
    res.json({ linked: result.rowCount > 0, discordUsername: result.rows[0]?.discord_username || "" });
  } catch (error) {
    res.status(503).json({ error: error.message || "Não foi possível consultar o vínculo Discord." });
  }
});

app.post("/api/discord/sincronizar", requireAuth, async (req, res) => {
  try {
    await requireDatabase();
    const link = await databasePool.query(
      "SELECT discord_user_id FROM discord_links WHERE roblox_user_id = $1",
      [String(req.robloxSession.userId)]
    );
    if (!link.rowCount) return res.status(403).json({ error: "Vincule sua conta Discord antes de sincronizar." });
    if (!discordBot || !discordBot.isReady()) return res.status(503).json({ error: "O bot Discord está offline no momento." });
    const result = await syncDiscordNicknameForLink(String(req.robloxSession.userId), String(link.rows[0].discord_user_id));
    if (result.skipped) return res.status(503).json({ error: "O bot ainda não está pronto para sincronizar." });
    if (!result.nickname) return res.status(502).json({ error: "Não foi possível obter sua patente Roblox." });
    res.set("Cache-Control", "no-store");
    res.json({ success: true, nickname: result.nickname, updated: result.updated, rolesAdded: result.rolesAdded, rolesRemoved: result.rolesRemoved, roleRank: result.roleRank, isGroupMember: result.isGroupMember });
  } catch (error) {
    console.error("Falha na sincronização manual da patente Discord:", error.message);
    res.status(502).json({ error: error.message || "Não foi possível sincronizar sua patente." });
  }
});

app.get("/auth/discord/iniciar", requireAuth, async (req, res) => {
  const config = await getDiscordOAuthConfig();
  if (!config) return res.status(503).send(oauthErrorPage("Vinculação Discord indisponível", "O administrador ainda precisa configurar o aplicativo Discord no servidor."));
  try {
    await requireDatabase();
  } catch (error) {
    return res.status(503).send(oauthErrorPage("Banco indisponível", error.message));
  }
  const state = base64Url(crypto.randomBytes(32));
  const secure = req.secure || req.get("x-forwarded-proto") === "https";
  discordLinkAuthorizations.set(state, {
    robloxUserId: String(req.robloxSession.userId),
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
  for (const [key, value] of discordLinkAuthorizations) {
    if (value.expiresAt < Date.now()) discordLinkAuthorizations.delete(key);
  }
  res.cookie("eb_discord_link_state", state, {
    httpOnly: true, secure, sameSite: "lax", path: "/auth/discord", maxAge: 10 * 60 * 1000,
  });
  const authorize = new URL("https://discord.com/oauth2/authorize");
  authorize.searchParams.set("client_id", config.clientId);
  authorize.searchParams.set("redirect_uri", config.redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "identify");
  authorize.searchParams.set("state", state);
  return res.redirect(authorize.toString());
});

app.get("/auth/discord/callback", async (req, res) => {
  const secure = req.secure || req.get("x-forwarded-proto") === "https";
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const cookieState = getCookie(req, "eb_discord_link_state");
  const pending = discordLinkAuthorizations.get(state);
  res.clearCookie("eb_discord_link_state", {
    httpOnly: true, secure, sameSite: "lax", path: "/auth/discord",
  });
  if (!state || !cookieState || cookieState !== state || !pending || pending.expiresAt < Date.now()) {
    discordLinkAuthorizations.delete(state);
    return res.status(400).send(oauthErrorPage("Vinculação não confirmada", "A solicitação expirou ou não corresponde a esta sessão. Entre novamente e tente vincular o Discord."));
  }
  discordLinkAuthorizations.delete(state);
  if (req.query.error) return res.redirect("/inicio?discord=cancelado");
  const code = typeof req.query.code === "string" ? req.query.code : "";
  if (!code) return res.status(400).send(oauthErrorPage("Resposta inválida", "O Discord não retornou o código de autorização."));
  const config = await getDiscordOAuthConfig();
  if (!config) return res.status(503).send(oauthErrorPage("Configuração ausente", "O aplicativo Discord não está configurado no servidor."));
  try {
    await requireDatabase();
    const tokenBody = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
    });
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: tokenBody,
      signal: AbortSignal.timeout(15000),
    });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || typeof token.access_token !== "string") throw new Error("O Discord não autorizou a vinculação.");
    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: "Bearer " + token.access_token, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    const discordUser = await userResponse.json();
    if (!userResponse.ok || !/^\d{17,20}$/.test(String(discordUser.id || ""))) throw new Error("Não foi possível identificar a conta Discord.");
    const discordUsername = String(discordUser.global_name || discordUser.username || "Usuário Discord").slice(0, 100);
    await databasePool.query(
      `INSERT INTO discord_links (roblox_user_id, discord_user_id, discord_username)
       VALUES ($1, $2, $3)
       ON CONFLICT (roblox_user_id) DO UPDATE
       SET discord_user_id = EXCLUDED.discord_user_id,
           discord_username = EXCLUDED.discord_username,
           updated_at = NOW()`,
      [pending.robloxUserId, String(discordUser.id), discordUsername]
    );
    try {
      const nicknameResult = await syncDiscordNicknameForLink(pending.robloxUserId, String(discordUser.id));
      if (nicknameResult.nickname) console.log(`Apelido Discord sincronizado: ${nicknameResult.nickname}`);
    } catch (nicknameError) {
      console.warn("Vínculo concluído, mas não foi possível sincronizar o apelido:", nicknameError.message);
    }
    return res.redirect("/inicio?discord=vinculado");
  } catch (error) {
    console.error("Falha ao vincular Discord:", error.message);
    return res.status(502).send(oauthErrorPage("Falha na vinculação", "Não foi possível concluir a vinculação. Confira a configuração do aplicativo Discord e tente novamente."));
  }
});

app.get("/auth/roblox/iniciar", (req, res) => {
  const config = getOAuthConfig();
  if (!config) return res.status(503).send(oauthErrorPage("Login Roblox não configurado", "O login ainda precisa ser configurado pelo administrador do site. Nenhuma senha Roblox deve ser inserida neste site."));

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
    return res.status(400).send(oauthErrorPage("Não foi possível confirmar o login", "A solicitação expirou ou não corresponde a esta sessão. Volte ao portal e tente entrar novamente."));
  }
  pendingAuthorizations.delete(state);
  if (req.query.error) return res.status(401).send(oauthErrorPage("Login cancelado", "A autorização Roblox foi cancelada. Você pode tentar novamente pelo portal."));
  const code = typeof req.query.code === "string" ? req.query.code : "";
  if (!code) return res.status(400).send(oauthErrorPage("Resposta inválida", "A Roblox não retornou o código de autorização. Tente novamente."));
  const config = getOAuthConfig();
  if (!config) return res.status(503).send(oauthErrorPage("Login Roblox não configurado", "A configuração do login não está disponível no servidor."));

  try {
    const tokenBody = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: config.redirectUri, client_id: config.clientId, client_secret: config.clientSecret, code_verifier: pending.verifier });
    const tokenResponse = await fetch(TOKEN_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: tokenBody, signal: AbortSignal.timeout(15000) });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || typeof token.access_token !== "string") throw new Error("Não foi possível trocar o código de autorização.");

    const userResponse = await fetch(USERINFO_ENDPOINT, { headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    const userInfo = await userResponse.json();
    if (!userResponse.ok || !/^\d+$/.test(String(userInfo.sub || ""))) throw new Error("Não foi possível identificar a conta Roblox autorizada.");

    const userId = String(userInfo.sub);
    let username = String(userInfo.preferred_username || userInfo.nickname || userInfo.name || userId);
    let displayName = String(userInfo.name || username);
    let avatarUrl = typeof userInfo.picture === "string" ? userInfo.picture : "";
    try {
      const profileResponse = await fetch(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`, { signal: AbortSignal.timeout(10000) });
      if (profileResponse.ok) { const profile = await profileResponse.json(); username = String(profile.name || username); displayName = String(profile.displayName || displayName); }
      if (!avatarUrl) {
        const thumbnailUrl = new URL("https://thumbnails.roblox.com/v1/users/avatar");
        thumbnailUrl.searchParams.set("userIds", userId); thumbnailUrl.searchParams.set("size", "150x150"); thumbnailUrl.searchParams.set("format", "Png"); thumbnailUrl.searchParams.set("isCircular", "false");
        const avatarResponse = await fetch(thumbnailUrl, { signal: AbortSignal.timeout(10000) });
        if (avatarResponse.ok) { const image = await avatarResponse.json(); avatarUrl = String(image.data && image.data[0] && image.data[0].imageUrl || ""); }
      }
    } catch (_profileError) {}
    const membership = await getGroupMembership(userId, username);
    const account = { userId, username, displayName, avatarUrl, ...membership, verifiedWith: "roblox-oauth" };
    await recordLoginConfirmation(account, "OAuth Roblox");
    setSessionCookie(req, res, account);
    res.set("Cache-Control", "no-store");
    return res.status(200).send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Login confirmado</title></head><body><p>Login confirmado. Redirecionando para o painel…</p><script>const account=${safeJson(account)};try{sessionStorage.setItem("ebVerifiedRoblox",JSON.stringify(account))}catch(_storageError){}location.replace(${safeJson(LOGIN_PATH)});</script></body></html>`);
  } catch (error) {
    console.error("Falha no login OAuth Roblox:", error.message);
    return res.status(502).send(oauthErrorPage("Falha no login Roblox", "Não foi possível concluir a autorização. Tente novamente; não informe sua senha Roblox neste site."));
  }
});


app.get("/portal", (req, res) => res.redirect(readSession(req) ? "/inicio" : "/entra-roblox"));

// Link personalizado para instalar o bot no servidor Discord.
app.get("/convite", (_req, res) => {
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId || !/^\\d{17,20}$/.test(clientId)) {
    return res.status(503).send("O convite do Discord ainda não está configurado. Defina DISCORD_CLIENT_ID no ambiente do serviço.");
  }
  const invite = new URL("https://discord.com/oauth2/authorize");
  invite.searchParams.set("client_id", clientId);
  invite.searchParams.set("scope", "bot applications.commands");
  invite.searchParams.set("permissions", "8");
  invite.searchParams.set("integration_type", "0");
  return res.redirect(302, invite.toString());
});

app.get("/", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#111710"><title>Exército Brasileiro | Portal Oficial</title><style>
*{box-sizing:border-box} :root{--gold:#c5a65e;--gold-light:#e2cf98;--olive:#758052;--ink:#10150f;--panel:#1b2319;--muted:#aeb6a5}
body{margin:0;min-height:100vh;color:#f1f0e8;background:radial-gradient(ellipse at 72% 22%,#52603a44,transparent 35%),radial-gradient(ellipse at 15% 90%,#303b2440,transparent 35%),#10150f;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
header{position:sticky;top:0;z-index:10;min-height:76px;padding:12px max(5%,calc((100% - 1180px)/2));display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:1px solid #c5a65e30;background:#10150ff0;backdrop-filter:blur(16px)}
.brand{display:flex;align-items:center;gap:12px;color:#f3f1e8;font-size:14px;font-weight:900;letter-spacing:1.3px}.brand:before{content:"EB";width:43px;height:43px;display:grid;place-items:center;border:1px solid var(--gold);border-radius:11px;color:var(--gold-light);background:linear-gradient(145deg,#303a27,#171e16);font-size:14px;letter-spacing:0;box-shadow:inset 0 0 0 3px #c5a65e12}.brand-text span{display:block;margin-top:4px;color:#9da794;font-size:9px;letter-spacing:2.2px}
nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}nav a{padding:10px 12px;border:1px solid transparent;border-radius:8px;color:#c1c8b9;font-size:11px;font-weight:850;letter-spacing:.65px;text-decoration:none;transition:.18s}nav a:hover{border-color:#c5a65e44;color:var(--gold-light);background:#c5a65e0d}
main{min-height:calc(100vh - 150px);padding:70px 22px 64px;display:grid;place-items:center}.hero{position:relative;overflow:hidden;width:min(100%,1120px);min-height:490px;display:grid;grid-template-columns:1.2fr .8fr;align-items:center;gap:28px;padding:clamp(28px,6vw,72px);border:1px solid #c5a65e35;border-radius:24px;background:linear-gradient(115deg,#20291eeF,#151c16f2 62%,#20291edb);box-shadow:0 30px 90px #0006}
.hero:before{content:"";position:absolute;inset:0 0 0 auto;width:44%;background:repeating-linear-gradient(135deg,transparent 0 18px,#c5a65e08 18px 19px);pointer-events:none}
.hero-copy{position:relative;z-index:1}.eyebrow{display:flex;align-items:center;gap:10px;margin-bottom:20px;color:var(--gold-light);font-size:10px;font-weight:900;letter-spacing:3px;text-transform:uppercase}.eyebrow:before{content:"";width:26px;height:2px;background:var(--gold)}
h1{max-width:720px;margin:0;color:#f4f1e7;font-size:clamp(42px,7vw,78px);font-weight:950;line-height:.98;letter-spacing:-2.5px;text-transform:uppercase}h1 span{color:var(--gold-light)}
.subtitle{max-width:570px;margin:23px 0 30px;color:#b8c0af;font-size:16px;line-height:1.8}
.buttons{display:flex;flex-wrap:wrap;gap:12px}.button{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:14px 20px;border:1px solid var(--gold);border-radius:9px;color:#161a11;background:linear-gradient(135deg,#ddc681,#b7984f);box-shadow:0 10px 28px #c5a65e24;font-size:12px;font-weight:950;letter-spacing:.7px;text-decoration:none;cursor:pointer;transition:transform .18s,filter .18s}.button:hover{transform:translateY(-2px);filter:brightness(1.08)}.button.secondary{border-color:#ffffff26;color:#e9e8dc;background:#ffffff08;box-shadow:none}
#status{min-height:20px;margin-top:18px;color:#b9c0b0;font-size:12px}
.hero-mark{position:relative;z-index:1;justify-self:center;width:min(100%,270px);aspect-ratio:1;display:grid;place-items:center;border:1px solid #c5a65e80;border-radius:50%;background:radial-gradient(circle,#53603a55,#182117 65%);box-shadow:0 0 0 12px #c5a65e08,0 0 0 28px #c5a65e05,0 22px 65px #0006}
.hero-mark:before{content:"EB";width:72%;height:72%;display:grid;place-items:center;border:1px solid #c5a65e55;border-radius:50%;color:#e0cc91;font-size:clamp(48px,8vw,76px);font-weight:950;letter-spacing:-4px;text-shadow:0 5px 25px #0008}
.hero-mark:after{content:"SERVIR • PROTEGER • HONRAR";position:absolute;bottom:12%;color:#cbb77d;font-size:8px;font-weight:900;letter-spacing:2px}
footer{padding:22px;color:#818b7b;font-size:11px;text-align:center;letter-spacing:.4px}footer a{margin:0 7px;color:#c5a65e;text-decoration:none}
@media(max-width:760px){header{align-items:flex-start;flex-direction:column;padding:13px 18px}nav{gap:3px}nav a{padding:8px}.hero{grid-template-columns:1fr;min-height:0;padding:34px 25px}.hero-mark{width:155px;grid-row:1;margin-bottom:5px}.hero-mark:after{font-size:6px}main{padding:34px 14px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
/* Texto e apresentação mais próximos de uma comunidade real */
.brand-text span{letter-spacing:1.1px;font-size:10px;color:#b9bcae}
nav a{letter-spacing:.5px!important;font-weight:650!important}
.hero{background:linear-gradient(115deg,#1b241b 0%,#171e17 65%,#20291d 100%)!important;border-color:#9b986d55!important;box-shadow:0 18px 48px #0003!important}
.eyebrow{letter-spacing:1.2px!important;color:#d0bd8b!important}
.subtitle{max-width:560px;color:#c4c9bc!important;font-size:16px!important;line-height:1.8!important}
.hero-copy h1{letter-spacing:-.7px!important}
.button{letter-spacing:.2px!important;text-transform:none!important;font-size:13px!important}
footer{letter-spacing:0!important;font-size:12px!important}
@media(max-width:760px){header{align-items:flex-start;flex-direction:column;padding:13px 18px}nav{gap:3px}nav a{padding:8px}.hero{grid-template-columns:1fr;min-height:0;padding:34px 25px}.hero-mark{width:155px;grid-row:1;margin-bottom:5px}.hero-mark:after{font-size:6px}main{padding:34px 14px}}
</style></head><body><header><div class="brand"><div class="brand-text">EXÉRCITO BRASILEIRO<span>NOSSO ESPAÇO · COMUNIDADE NO ROBLOX</span></div></div><nav aria-label="Navegação principal"><a href="#acesso">Início</a><a href="/entrar-roblox">Entrar</a><a href="https://discord.gg/exercitobielebzinho" target="_blank" rel="noopener noreferrer">DISCORD</a></nav></header><main><section class="hero" id="acesso"><div class="hero-copy"><div class="eyebrow">Seja bem-vindo ao nosso grupo</div><h1>EXÉRCITO<br><span>BRASILEIRO</span></h1><p class="subtitle">Aqui você encontra as informações do grupo, consulta a hierarquia e fica por dentro do que acontece no nosso Exército.</p><div class="buttons"><a class="button" href="/entrar-roblox">Entrar com Roblox&nbsp; ↗</a><a class="button secondary" href="https://discord.gg/exercitobielebzinho" target="_blank" rel="noopener noreferrer">Conversar no Discord</a></div><p id="status" aria-live="polite"></p></div><div class="hero-mark" aria-hidden="true"></div></section></main><footer>Feito para a nossa comunidade · <a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></footer></body></html>`);
});

const dashboardCss = `
.site-admin-entry{display:inline-flex;align-items:center;gap:8px;margin-right:10px;padding:10px 14px;border:1px solid #c7a86a88;border-radius:9px;color:#e2cf98!important;background:linear-gradient(135deg,#34412d,#1b251b);font-size:10px;font-weight:900;letter-spacing:1px;text-decoration:none;box-shadow:0 5px 18px #0003;transition:.18s}.site-admin-entry:hover{border-color:#e2cf98;background:#3b482f;transform:translateY(-1px)}
*{box-sizing:border-box}body{margin:0;min-height:100vh;color:#edf5f0;background:#111412;font-family:Arial,Helvetica,sans-serif}.sidebar{position:fixed;inset:0 auto 0 0;width:276px;padding:20px 14px;background:linear-gradient(180deg,#252b29,#151b18);border-right:1px solid #ffffff14}.side-header{display:flex;align-items:center;min-height:48px;padding:2px 3px 17px;border-bottom:1px dashed #23c87588}.side-title{font-size:18px;font-weight:900;letter-spacing:.3px}.account-card{margin-top:20px;padding:11px;border:1px solid #28cf7a8a;border-radius:18px;background:#121916}.account-row{display:flex;align-items:center;gap:10px}.account-avatar,.welcome-avatar{overflow:hidden;display:grid;place-items:center;border:2px solid #22d77a;background:#25302a;color:#43ee91;font-weight:900}.account-avatar{width:43px;height:43px;flex:0 0 43px;border-radius:12px}.account-avatar img,.welcome-avatar img{width:100%;height:100%;object-fit:cover;display:none}.account-name{margin:0 0 3px;font-size:14px;font-weight:800}.account-rank{margin:0;color:#aebbb2;font-size:12px}.side-nav{display:grid;gap:7px;margin-top:22px}.side-nav a{padding:11px 12px;border-radius:10px;color:#bdc9c1;font-size:14px;font-weight:700;text-decoration:none}.side-nav a.active,.side-nav a:hover{color:#45ee98;background:#ffffff0c}.main-area{min-height:100vh;margin-left:276px}.topbar{height:68px;display:flex;align-items:center;justify-content:flex-end;padding:0 34px;border-bottom:1px solid #ffffff12}.topbar a{color:#c5d0c9;font-size:12px;font-weight:800;text-decoration:none}.dashboard{width:min(100%,1120px);margin:auto;padding:30px 34px 60px}.page-title{display:flex;align-items:center;gap:14px;margin:0 0 28px;font-size:34px}.home-icon{width:52px;height:52px;display:grid;place-items:center;border:1px solid #75ffc0;border-radius:50%;color:#062214;background:linear-gradient(145deg,#55ffad,#0dc66b)}.underline{width:56px;height:4px;margin-top:-20px;margin-bottom:28px;background:#19e77b}.grid{display:grid;grid-template-columns:1.5fr 1fr;gap:22px}.welcome,.hierarchy-card{padding:18px;border:1px solid #16864c88;border-radius:19px;background:#121916}.welcome{display:flex;align-items:center;gap:14px;min-height:145px}.welcome-avatar{width:56px;height:56px;flex:0 0 56px;border-radius:15px}.welcome h2{margin:0 0 8px;font-size:21px}.welcome p{margin:0;color:#98d9b5;font-weight:700}.hierarchy-card{display:flex;flex-direction:column;justify-content:center;color:inherit;text-decoration:none;border-color:#ffffff20}.hierarchy-card:hover{border-color:#24d77c}.hierarchy-card strong{margin:10px 0 6px}.hierarchy-card span{color:#a1ada5;font-size:13px}.hierarchy-hero{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:24px;padding:21px;border:1px solid #42f59b70;border-radius:18px;background:linear-gradient(130deg,#1d2c23,#151b18)}.hierarchy-hero h2{margin:0 0 6px;font-size:24px}.hierarchy-hero p{margin:0;color:#aebbb3;font-size:13px}.your-rank{padding:10px 14px;border:1px solid #42f59b70;border-radius:12px;color:#42f59b;font-size:13px;font-weight:800}.hierarchy-sections{display:grid;gap:20px}.hierarchy-section{position:relative;padding-left:17px}.hierarchy-section::before{position:absolute;inset:1px auto 1px 0;width:4px;border-radius:8px;background:var(--section-color,#42d66b);content:""}.section-title{display:flex;align-items:center;gap:9px;margin:0 0 11px;font-size:15px;font-weight:900}.section-dot{width:10px;height:10px;border-radius:50%;background:var(--section-color,#42d66b);box-shadow:0 0 12px color-mix(in srgb,var(--section-color,#42d66b),transparent 40%)}.rank-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,205px),1fr));gap:9px}.rank-card{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 10px;border:1px solid #ffffff18;border-radius:12px;background:linear-gradient(110deg,color-mix(in srgb,var(--section-color,#42d66b),transparent 89%),#1a1e1c 55%)}.rank-number{width:28px;height:28px;display:grid;place-items:center;flex:0 0 28px;border:1px solid var(--section-color,#42d66b);border-radius:8px;color:#f1f5f2;background:#111613;font-size:12px;font-weight:900}.rank-meta{min-width:0}.rank-name{overflow-wrap:anywhere;color:#f1f5f2;font-size:12px;font-weight:800;line-height:1.35}.rank-count{margin-top:3px;color:#9eaaa2;font-size:11px}.hierarchy-loading{padding:20px;color:#aebbb3}.hierarchy-error{color:#ffaaa5}.group-link{display:inline-block;margin-top:24px;color:#55efa0;font-size:13px;font-weight:700;text-decoration:none}.group-link:hover{text-decoration:underline}@media(max-width:760px){.sidebar{position:relative;width:100%;padding:12px 14px}.main-area{margin-left:0}.side-nav{display:flex;margin-top:10px}.topbar{height:48px}.dashboard{padding:22px 16px}.rank-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr))}}@media(max-width:520px){.grid{grid-template-columns:1fr}.page-title{font-size:29px}.hierarchy-hero{align-items:flex-start;flex-direction:column}.rank-grid{grid-template-columns:1fr 1fr}.rank-card{padding:7px}.rank-name{font-size:11px}}
/* Layout responsivo para computadores, tablets e celulares */
.dashboard{min-width:0}
.dashboard img,.dashboard input,.dashboard select,.dashboard textarea,.dashboard button{max-width:100%}
.dashboard input,.dashboard select,.dashboard textarea{min-width:0}
.main-area{min-width:0}
.side-nav{flex-wrap:wrap}
.side-nav a{min-height:40px;display:flex;align-items:center}
@media(min-width:761px){
  .sidebar{z-index:5;overflow-y:auto}
  .main-area{width:calc(100% - 276px)}
  .dashboard{padding-left:clamp(24px,3vw,42px);padding-right:clamp(24px,3vw,42px)}
}
@media(max-width:760px){
  .sidebar{position:relative;inset:auto;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;width:100%;padding:14px 16px}
  .side-header{min-height:38px;padding:0 2px 10px}
  .account-card{margin-top:0;padding:9px 11px}
  .side-nav{display:flex;flex-wrap:wrap;gap:7px;margin-top:0}
  .side-nav a{flex:1 1 120px;justify-content:center;padding:10px 12px;text-align:center}
  .main-area{width:100%;margin:0}
  .topbar{position:relative;height:auto;min-height:48px;padding:12px 18px}
  .dashboard{width:100%;padding:22px 18px 40px}
  .grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
  .welcome,.hierarchy-card{min-width:0}
}
@media(max-width:520px){
  .side-title{font-size:16px}
  .account-card{border-radius:13px}
  .side-nav a{flex:1 1 calc(50% - 7px);font-size:13px}
  .dashboard{padding:18px 13px 32px}
  .page-title{gap:10px;margin-bottom:22px;font-size:clamp(23px,7vw,29px);overflow-wrap:anywhere}
  .home-icon{width:44px;height:44px;flex:0 0 44px}
  .underline{margin-top:-14px;margin-bottom:22px}
  .grid{grid-template-columns:minmax(0,1fr)}
  .welcome{min-height:112px;padding:14px}
  .welcome h2{font-size:18px;overflow-wrap:anywhere}
  .hierarchy-hero{padding:16px}
  .hierarchy-hero h2{font-size:20px}
  .rank-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .rank-card{min-width:0;gap:7px}
  .rank-meta{overflow-wrap:anywhere}
  .topbar{justify-content:flex-end}
  .dashboard form{width:100%;max-width:100%}
  .dashboard form input,.dashboard form select,.dashboard form textarea,.dashboard form button,
  .dashboard form [type="submit"]{width:100%;min-height:44px}
  .dashboard table{display:block;width:100%;overflow-x:auto;white-space:nowrap}
}
@media(max-width:360px){
  .rank-grid{grid-template-columns:minmax(0,1fr)}
  .side-nav a{flex-basis:100%}
  .dashboard{padding-right:10px;padding-left:10px}
}

.profile-column{display:grid;align-content:start;gap:13px;min-width:0}
.home-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;max-width:900px}.home-profile{min-height:230px;padding:28px 34px;gap:30px;border-radius:20px}.home-profile .welcome-avatar{width:170px;height:170px;flex:0 0 170px;border-radius:24px;border-width:3px;box-shadow:0 0 0 8px #42f59b12,0 16px 36px #0005}.home-profile .welcome-avatar img{object-fit:cover}.home-profile-info{min-width:0}.home-profile-label{display:block;margin-bottom:10px;color:#62eaa1;font-size:11px;font-weight:900;letter-spacing:2.2px}.home-profile h2{font-size:clamp(25px,4vw,34px);overflow-wrap:anywhere}.home-profile p{font-size:15px}.home-content{display:grid;gap:16px}.home-shortcuts{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.home-shortcut{min-height:88px;padding:15px}.home-legal-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.home-legal-card{display:flex;align-items:center;gap:13px;min-width:0;min-height:82px;padding:15px 17px;border:1px solid #ffffff1b;border-radius:14px;color:#eef5f0;background:linear-gradient(110deg,#18251d,#121915);text-decoration:none;transition:border-color .18s,transform .18s,background .18s}.home-legal-card:hover{transform:translateY(-2px);border-color:#42f59b88;background:#1b3024}.home-legal-card strong,.home-legal-card small{display:block}.home-legal-card strong{font-size:14px}.home-legal-card small{margin-top:4px;color:#9eafa4;font-size:11px;line-height:1.4}.legal-card-icon{width:40px;height:40px;display:grid;place-items:center;flex:0 0 40px;border:1px solid #42f59b55;border-radius:11px;color:#42f59b;background:#42f59b10;font-size:21px}.home-legal-card .shortcut-arrow{margin-left:auto}@media(max-width:760px){.home-profile{padding:22px;gap:22px}.home-profile .welcome-avatar{width:140px;height:140px;flex-basis:140px}.home-shortcuts{grid-template-columns:1fr}}@media(max-width:520px){.home-profile{min-height:0;flex-direction:column;align-items:center;text-align:center;padding:22px 16px;gap:18px}.home-profile .welcome-avatar{width:150px;height:150px;flex-basis:150px}.home-profile h2{font-size:24px}.home-legal-links{grid-template-columns:1fr}.home-legal-card{min-height:76px}}
.home-shortcuts{display:grid;gap:9px}
.home-shortcut{display:flex;align-items:center;gap:12px;min-width:0;padding:13px 15px;border:1px solid #ffffff1b;border-radius:13px;color:#eef5f0;background:linear-gradient(110deg,#1b2820,#151b18);text-decoration:none;transition:border-color .18s,transform .18s,background .18s}
.home-shortcut:hover{transform:translateY(-2px);border-color:#42f59b88;background:#1b3024}
.shortcut-icon{width:38px;height:38px;display:grid;place-items:center;flex:0 0 38px;border:1px solid #42f59b66;border-radius:11px;color:#42f59b;background:#42f59b12;font-size:19px}
.home-shortcut strong,.home-shortcut small{display:block}
.home-shortcut strong{font-size:14px}
.home-shortcut small{margin-top:4px;color:#9eafa4;font-size:11px;line-height:1.4}
.shortcut-arrow{margin-left:auto;color:#42f59b;font-size:25px;line-height:1}
@media(max-width:760px){.profile-column{width:100%}}
@media(max-width:520px){.home-shortcut{padding:12px}.shortcut-icon{width:36px;height:36px;flex-basis:36px}}

/* Refinamento visual global */
:root{color-scheme:dark;scrollbar-color:#355543 #101612}
html{scroll-behavior:smooth}
body{background:radial-gradient(ellipse at 82% 0%,#1b3025 0%,transparent 38%),#0d120f;line-height:1.5;-webkit-font-smoothing:antialiased}
a,button,input,select,textarea{-webkit-tap-highlight-color:transparent}
:focus-visible{outline:2px solid #65f5a8;outline-offset:3px}
::selection{color:#06140c;background:#69f5a9}
.sidebar{background:linear-gradient(180deg,#18231c 0%,#111813 100%);border-right-color:#ffffff12;box-shadow:12px 0 40px #0002}
.side-header{border-bottom-style:solid;border-bottom-color:#42f59b55}
.side-title{letter-spacing:.6px}
.account-card{background:linear-gradient(135deg,#1b2b21,#121a15);box-shadow:0 10px 28px #0002}
.main-area{background:transparent}
.topbar{background:#0d120fb8;backdrop-filter:blur(14px);border-bottom-color:#ffffff10}
.topbar a{padding:9px 13px;border:1px solid #ffffff18;border-radius:10px;transition:.18s}
.topbar a:hover{color:#55efa0;border-color:#42f59b88;background:#42f59b0b}
.dashboard{max-width:1240px}
.page-title{font-weight:850;letter-spacing:-.8px;line-height:1.15}
.home-icon{box-shadow:0 8px 24px #18d87524}
.underline{height:3px;border-radius:9px;box-shadow:0 0 16px #19e77b45}
.welcome,.hierarchy-card,.hierarchy-hero,.channel-page{box-shadow:0 18px 45px #0002}
.welcome{background:linear-gradient(135deg,#17251c,#111713);border-color:#42f59b35}
.welcome-avatar{box-shadow:0 0 0 5px #42f59b10}
.welcome h2{letter-spacing:-.35px}
.home-shortcut{min-height:66px;box-shadow:0 8px 20px #00000016}
.home-shortcut:focus-visible,.channel-link:focus-visible{outline-offset:2px}
.hierarchy-hero{background:radial-gradient(ellipse at 90% 0%,#28583a55,transparent 50%),linear-gradient(130deg,#1b2c21,#121916)}
.your-rank{background:#42f59b0c}
.rank-card{transition:transform .16s,border-color .16s,background .16s}
.rank-card:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--section-color,#42d66b),transparent 35%)}
.group-link{padding:9px 0}
button,input,select,textarea{font:inherit}
@media(hover:none){.home-shortcut:hover,.rank-card:hover{transform:none}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
@media(max-width:760px){
 .sidebar{box-shadow:0 10px 28px #0003;border-right:0;border-bottom:1px solid #ffffff12}
 .account-card{max-width:100%}
 .main-area{min-height:calc(100vh - 170px)}
 .dashboard{max-width:100%;padding-top:25px}
}
.mobile-menu-toggle{display:none}.sidebar-backdrop{display:none}
@media(max-width:760px){
 .sidebar{position:fixed;inset:0 auto 0 0;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:12px;width:min(84vw,310px);height:100dvh;max-height:100dvh;overflow-y:auto;padding:18px 16px;z-index:1002;border-right:1px solid #42f59b44;border-bottom:0;border-radius:0 18px 18px 0;box-shadow:18px 0 55px #0009;transform:translateX(-105%);visibility:hidden;transition:transform .24s ease,visibility .24s ease}
 .sidebar.is-open{transform:translateX(0);visibility:visible}
 .sidebar-backdrop{position:fixed;inset:0;z-index:1001;display:block;width:100%;height:100%;padding:0;border:0;background:#0009;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .24s ease,visibility .24s ease}
 .sidebar-backdrop.is-visible{opacity:1;visibility:visible;pointer-events:auto}
 .mobile-menu-toggle{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:40px;padding:0 13px;border:1px solid #42f59b66;border-radius:10px;color:#57efa0;background:#42f59b12;font-size:12px;font-weight:900;cursor:pointer}
 .topbar{position:sticky;top:0;z-index:1000;justify-content:space-between;gap:12px;min-height:58px;padding:9px 14px;background:#0d120fee;backdrop-filter:blur(14px)}
 .topbar>a{margin-left:auto}
 .main-area{width:100%;margin:0;min-height:100vh}
 body.menu-open{overflow:hidden}
}
@media(prefers-reduced-motion:reduce){.sidebar,.sidebar-backdrop{transition:none}}

@media(max-width:520px){
 .page-title{letter-spacing:-.5px}
 .welcome{gap:12px}
 .home-shortcut{min-height:62px}
 .channel-page{padding:19px;border-radius:15px}
 .channel-info-grid{grid-template-columns:minmax(0,1fr)}
 .channel-action-row{gap:8px}
 .channel-action{flex:1 1 140px}
}

/* Identidade visual militar — camada de acabamento */
:root{color-scheme:dark;--eb-olive:#68754a;--eb-olive-light:#899565;--eb-gold:#c5a65e;--eb-gold-soft:#dfca91;--eb-bg:#10140f;--eb-panel:#171d16;--eb-panel-2:#1d251c;--eb-line:#c5a65e2b;--eb-muted:#aab2a1}
body{color:#f0f0e8;background:radial-gradient(ellipse at 78% 0%,#34402a55 0,transparent 38%),linear-gradient(145deg,#111710,#0d110e 58%,#151a12);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;letter-spacing:.05px}
.sidebar{background:linear-gradient(180deg,#20291d 0%,#171e17 48%,#121711 100%);border-right:1px solid var(--eb-line);box-shadow:12px 0 38px #0002}
.side-header{border-bottom:1px solid var(--eb-line)}
.side-title{display:flex;align-items:center;gap:11px;color:#f1eee3;font-size:15px;letter-spacing:1.2px;text-transform:uppercase}
.side-title:before{content:"EB";display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--eb-gold);border-radius:9px;color:var(--eb-gold-soft);background:#c5a65e12;font-size:12px;letter-spacing:0}
.account-card{border:1px solid var(--eb-line);border-radius:13px;background:linear-gradient(135deg,#283324,#1a2119);box-shadow:inset 0 1px #ffffff08}
.account-avatar,.welcome-avatar{border-color:var(--eb-gold);background:#303b29;color:var(--eb-gold-soft)}
.account-name{color:#f1f0e7}.account-rank{color:#c5cbb8}
.side-nav{gap:5px}.side-nav a{padding:12px 13px;border:1px solid transparent;border-radius:9px;color:#c0c7b9;font-size:13px;transition:.18s}
.side-nav a:before{content:"";display:inline-block;width:5px;height:5px;margin:0 10px 2px 0;border-radius:50%;background:#727d58}
.side-nav a.active,.side-nav a:hover{border-color:#c5a65e30;color:#e4d09a;background:linear-gradient(90deg,#c5a65e16,#c5a65e04)}
.side-nav a.active:before{background:var(--eb-gold);box-shadow:0 0 10px #c5a65e88}
.main-area{background:transparent}.topbar{border-bottom:1px solid #ffffff0d;background:#11171088;backdrop-filter:blur(14px)}
.topbar a{padding:9px 12px;border:1px solid var(--eb-line);border-radius:8px;color:#d3c18e;letter-spacing:.5px;transition:.18s}
.topbar a:hover{background:#c5a65e12;border-color:#c5a65e77}
.dashboard{max-width:1240px;padding-top:36px}
.page-title{color:#f2f0e7;font-size:clamp(25px,3vw,34px);font-weight:850;letter-spacing:-.7px}
.home-icon{border:1px solid var(--eb-gold);border-radius:12px;color:var(--eb-gold-soft);background:linear-gradient(145deg,#414a30,#20291d);box-shadow:0 8px 24px #0003}
.underline{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--eb-gold),transparent)}
.welcome,.hierarchy-card,.hierarchy-hero,.channel-page,.rules-document-shell{border-color:var(--eb-line);border-radius:15px;background:linear-gradient(145deg,#20281e,#171d17);box-shadow:0 16px 40px #0002}
.welcome{min-height:132px}.welcome h2{color:#f0eee4}.welcome p{color:#d1bd80}
.hierarchy-card:hover{border-color:#c5a65e88;transform:translateY(-2px)}
.hierarchy-hero{background:linear-gradient(120deg,#303a28,#1a2119)}
.your-rank{border-color:#c5a65e66;color:#e1cb8f;background:#c5a65e0c}
.hierarchy-section{padding-left:18px}.hierarchy-section:before{width:3px;background:var(--eb-gold)}
.section-title{color:#e9e6d9}.section-dot{box-shadow:0 0 12px #c5a65e55}
.rank-card{border-color:#ffffff14;border-radius:10px;background:linear-gradient(110deg,#c5a65e0b,#1a211a 62%);transition:.18s}
.rank-card:hover{border-color:#c5a65e66;transform:translateY(-2px)}
.rank-number{border-color:#c5a65e66;color:#e4d09a;background:#171d16}
.rank-name{color:#e7e8dc}.rank-count{color:#aab2a1}
.home-shortcut,.home-legal-card,.channel-info-card{border-color:#ffffff16;border-radius:12px;background:linear-gradient(130deg,#20281e,#171d17);transition:transform .18s,border-color .18s,background .18s}
.home-shortcut:hover,.home-legal-card:hover{border-color:#c5a65e77;background:#c5a65e0c;transform:translateY(-2px)}
.shortcut-icon,.legal-card-icon{color:var(--eb-gold-soft);background:#c5a65e12;border:1px solid #c5a65e22}
.home-shortcut strong,.home-legal-card strong{color:#efeee5}.home-shortcut small,.home-legal-card small{color:#aab2a1}
.shortcut-arrow{color:var(--eb-gold)}
.channel-page{border-radius:16px}.channel-page h2{color:#f1eee4}.channel-eyebrow{color:var(--eb-gold-soft)}
.channel-category{border-color:#ffffff12;background:#ffffff04}.category-toggle:hover{color:var(--eb-gold-soft)}
.channel-link:hover,.channel-link.active{color:var(--eb-gold-soft);background:#c5a65e12}
.rules-document-shell{border-color:var(--eb-line);background:#151c15}
.rules-document-tab.active{border-color:#c5a65e88;background:#c5a65e12;box-shadow:inset 3px 0 var(--eb-gold)}
.rules-document-tab.active span{color:#e0d1a4}
.rules-theme-toggle:hover,.rules-theme-toggle.active{border-color:#c5a65e88;background:#c5a65e12;color:#e3d09a}
.group-link,.channel-action{border-color:#c5a65e66!important;color:#e0ca8c!important;background:#c5a65e0d!important}
button,.button,.home-shortcut,.channel-action{font-family:inherit}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--eb-gold);outline-offset:3px}
@media(max-width:760px){.sidebar{background:linear-gradient(180deg,#20291d,#121711);border-right-color:var(--eb-line)}.mobile-menu-toggle{border-color:#c5a65e66;color:#e0ca8c;background:#c5a65e12}}
@media(max-width:520px){.dashboard{padding:23px 16px 44px}.page-title{gap:11px}.home-icon{width:44px;height:44px}}
`;

function renderDashboard(res, content, title, isSiteOwner = false) {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Quartel Geral</title><style>${dashboardCss}</style>${channelNavigationStyles}</head><body><aside class="sidebar" id="dashboard-sidebar"><div class="side-header"><div class="side-title">Quartel Geral</div></div><section class="account-card"><div class="account-row"><div class="account-avatar"><span id="fallback">?</span><img id="sidebar-avatar" alt="Avatar Roblox"></div><div><p id="sidebar-name" class="account-name">Verificando...</p><p id="sidebar-rank" class="account-rank">Carregando cargo</p></div></div></section><nav class="side-nav"><a href="/inicio" class="${title === "Início" ? "active" : ""}">⌂ &nbsp; Início</a><a href="/hierarquia" class="${title === "Hierarquia" ? "active" : ""}">♧ &nbsp; Hierarquia</a></nav></aside><button class="sidebar-backdrop" id="sidebar-backdrop" type="button" aria-label="Fechar menu" tabindex="-1"></button><div class="main-area"><header class="topbar"><button class="mobile-menu-toggle" id="mobile-menu-toggle" type="button" aria-controls="dashboard-sidebar" aria-expanded="false"><span aria-hidden="true">☰</span><span>MENU</span></button>${isSiteOwner ? '<a href="/painel" class="site-admin-entry" aria-label="Abrir painel administrativo">⚙ PAINEL ADM</a>' : ''}<a href="/sair">SAIR PARA O PORTAL</a></header><main class="dashboard">${content}</main></div><script>
(()=>{let account;try{account=JSON.parse(sessionStorage.getItem("ebVerifiedRoblox")||"null")}catch(_e){}if(!account||typeof account.username!=="string")return location.replace("/entra-roblox?retorno="+encodeURIComponent(location.pathname));const rank=account.roleName||account.rank||"Cargo indisponível";document.getElementById("sidebar-name").textContent=account.username;document.getElementById("sidebar-rank").textContent=rank;const img=document.getElementById("sidebar-avatar");if(account.avatarUrl&&account.avatarUrl.startsWith("https://")){img.onload=()=>{img.style.display="block";document.getElementById("fallback").style.display="none"};img.src=account.avatarUrl}const welcome=document.getElementById("welcome-name"),welcomeRank=document.getElementById("welcome-rank"),welcomeAvatar=document.getElementById("welcome-avatar");if(welcome)welcome.textContent="Olá, "+account.username;if(welcomeRank)welcomeRank.textContent=rank;if(welcomeAvatar&&account.avatarUrl){welcomeAvatar.onload=()=>{welcomeAvatar.style.display="block";document.getElementById("welcome-fallback").style.display="none"};welcomeAvatar.src=account.avatarUrl}const yourRank=document.getElementById("your-rank");if(yourRank)yourRank.textContent="Sua patente: "+rank;if(document.getElementById("hierarchy-sections"))loadHierarchy(account);const discordStatus=document.getElementById("discord-link-status"),discordButton=document.getElementById("discord-link-button"),discordSyncButton=document.getElementById("discord-sync-button");if(discordStatus&&discordButton){fetch("/api/discord/vinculo",{cache:"no-store"}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"Falha ao consultar vínculo");if(data.linked){discordStatus.textContent="Vinculado à conta Discord: "+data.discordUsername;discordButton.textContent="Vincular outra conta";if(discordSyncButton)discordSyncButton.style.display="inline-flex"}else{discordStatus.textContent="Nenhuma conta Discord vinculada.";if(discordSyncButton)discordSyncButton.remove()}}).catch(error=>{discordStatus.textContent=error.message;discordButton.style.display="none";if(discordSyncButton)discordSyncButton.remove()})}if(discordSyncButton){discordSyncButton.addEventListener("click",async()=>{discordSyncButton.disabled=true;discordSyncButton.textContent="Sincronizando...";try{const response=await fetch("/api/discord/sincronizar",{method:"POST",headers:{"Accept":"application/json"},cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Falha ao sincronizar.");discordStatus.textContent="Patente sincronizada no Discord: "+data.nickname;discordSyncButton.textContent="Sincronizado!"}catch(error){discordStatus.textContent=error.message;discordSyncButton.textContent="Tentar novamente"}finally{discordSyncButton.disabled=false}})}})();
async function loadHierarchy(account){const root=document.getElementById("hierarchy-sections");try{const response=await fetch("/api/roblox/hierarquia");const data=await response.json();if(!response.ok)throw Error(data.error||"Não foi possível carregar os cargos.");root.replaceChildren();for(const section of data.sections){const sectionEl=document.createElement("section");sectionEl.className="hierarchy-section";sectionEl.style.setProperty("--section-color",section.color);const heading=document.createElement("h3");heading.className="section-title";const dot=document.createElement("span");dot.className="section-dot";const text=document.createElement("span");text.textContent=section.title;heading.append(dot,text);sectionEl.append(heading);const grid=document.createElement("div");grid.className="rank-grid";for(const role of section.roles){const card=document.createElement("article");card.className="rank-card";const number=document.createElement("span");number.className="rank-number";number.textContent=role.rank;const meta=document.createElement("div");meta.className="rank-meta";const name=document.createElement("div");name.className="rank-name";name.textContent=role.name;const count=document.createElement("div");count.className="rank-count";count.textContent=Number(role.memberCount).toLocaleString("pt-BR")+(Number(role.memberCount)===1?" membro":" membros");meta.append(name,count);card.append(number,meta);grid.append(card)}sectionEl.append(grid);root.append(sectionEl)}}catch(error){root.textContent=error.message;root.classList.add("hierarchy-error")}}
</script><script>
(()=>{const sidebar=document.getElementById("dashboard-sidebar"),toggle=document.getElementById("mobile-menu-toggle"),backdrop=document.getElementById("sidebar-backdrop");if(!sidebar||!toggle||!backdrop)return;const mobile=()=>window.matchMedia("(max-width:760px)").matches;function setOpen(open){if(!mobile())open=false;sidebar.classList.toggle("is-open",open);backdrop.classList.toggle("is-visible",open);toggle.setAttribute("aria-expanded",String(open));toggle.querySelector("span:last-child").textContent=open?"FECHAR":"MENU";document.body.classList.toggle("menu-open",open)}toggle.addEventListener("click",()=>setOpen(!sidebar.classList.contains("is-open")));backdrop.addEventListener("click",()=>setOpen(false));sidebar.querySelectorAll(".side-nav a").forEach(link=>link.addEventListener("click",()=>setOpen(false)));document.addEventListener("keydown",event=>{if(event.key==="Escape")setOpen(false)});window.addEventListener("resize",()=>{if(!mobile())setOpen(false)})})();
</script>${channelNavigationScript}</body></html>`);
}

app.get("/api/painel/logs/acessos", requireAuth, requireRoleManagerOwner, async (_req, res) => {
  try {
    await requireDatabase();
    const result = await databasePool.query(
      `SELECT id, roblox_user_id, username, display_name, auth_method, rank_name, confirmed_at
       FROM roblox_login_logs
       ORDER BY confirmed_at DESC
       LIMIT 200`
    );
    res.set("Cache-Control", "no-store");
    res.json({ logs: result.rows });
  } catch (error) {
    res.status(503).json({ error: error.message || "Não foi possível carregar os logs de acesso." });
  }
});

app.get("/painel/logs", requireAuth, requireRoleManagerOwner, (_req, res) => {
  const content = `<section style="max-width:1120px;margin:0 auto;color:#eef5f0">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:20px">
      <div><p style="margin:0 0 7px;color:#58e99d;font-size:10px;font-weight:900;letter-spacing:2px">AUDITORIA DE ACESSO</p><h1 style="margin:0;font-size:clamp(24px,4vw,32px)">Logs de entrada</h1><p style="margin:8px 0 0;color:#aab8af;font-size:13px">Contas Roblox que concluíram a autenticação e confirmaram a entrada no portal.</p></div>
      <div style="display:flex;gap:9px;flex-wrap:wrap"><a href="/painel" style="display:inline-flex;align-items:center;padding:10px 14px;border:1px solid #42f59b55;border-radius:9px;color:#65eaa2;text-decoration:none;font-size:12px;font-weight:800">← Voltar ao painel</a><button id="login-logs-refresh" type="button" style="padding:10px 14px;border:0;border-radius:9px;color:#06140c;background:#42f59b;font-weight:900;cursor:pointer">Atualizar</button></div>
    </div>
    <div id="login-logs-status" style="margin-bottom:14px;padding:12px 14px;border:1px solid #ffffff20;border-radius:10px;color:#c5d1c9;background:#0d1510;font-size:12px">Carregando registros...</div>
    <div style="overflow-x:auto;border:1px solid #ffffff1b;border-radius:13px;background:#111a14">
      <table style="width:100%;border-collapse:collapse;min-width:680px;text-align:left">
        <thead><tr style="color:#8fa196;background:#0c120e;font-size:11px;text-transform:uppercase;letter-spacing:.7px"><th style="padding:14px">Conta Roblox</th><th style="padding:14px">ID Roblox</th><th style="padding:14px">Método</th><th style="padding:14px">Patente no momento</th><th style="padding:14px">Confirmação</th></tr></thead>
        <tbody id="login-logs-body"><tr><td colspan="5" style="padding:24px;color:#9aaba0;text-align:center">Carregando...</td></tr></tbody>
      </table>
    </div>
    <p style="margin:12px 0 0;color:#819187;font-size:11px">São exibidas as 200 confirmações mais recentes. O horário é apresentado no fuso de Brasília.</p>
  </section>
  <script>
  (()=>{
    const body=document.getElementById("login-logs-body");
    const status=document.getElementById("login-logs-status");
    const refresh=document.getElementById("login-logs-refresh");
    function cell(row,value){const td=document.createElement("td");td.style.cssText="padding:13px 14px;border-top:1px solid #ffffff12;color:#dce8df;font-size:12px";td.textContent=value;row.append(td)}
    async function load(){
      refresh.disabled=true;refresh.textContent="Carregando...";status.textContent="Buscando confirmações recentes...";
      try{
        const response=await fetch("/api/painel/logs/acessos",{headers:{Accept:"application/json"},cache:"no-store"});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||"Falha ao consultar os registros.");
        body.replaceChildren();
        if(!Array.isArray(data.logs)||!data.logs.length){
          const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.textContent="Ainda não há confirmações registradas.";td.style.cssText="padding:24px;color:#9aaba0;text-align:center";tr.append(td);body.append(tr);
        }else{
          for(const item of data.logs){
            const tr=document.createElement("tr");
            cell(tr,(item.username||"Não informado")+(item.display_name&&item.display_name!==item.username?" · "+item.display_name:""));
            cell(tr,item.roblox_user_id||"—");
            cell(tr,item.auth_method||"—");
            cell(tr,item.rank_name||"Não informado");
            const date=new Date(item.confirmed_at);
            cell(tr,Number.isNaN(date.getTime())?"—":date.toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"}));
            body.append(tr);
          }
        }
        status.textContent=data.logs.length+" confirmação(ões) carregada(s).";
      }catch(error){status.textContent=error.message;body.replaceChildren()}
      finally{refresh.disabled=false;refresh.textContent="Atualizar"}
    }
    refresh.addEventListener("click",load);load();
  })();
  </script>`;
  renderDashboard(res, content, "Logs de acesso");
});


async function getTicketConfig(guildId) {
  await requireDatabase();
  const r = await databasePool.query("SELECT * FROM discord_ticket_configs WHERE guild_id=$1 LIMIT 1", [String(guildId)]);
  return r.rows[0] || null;
}
function cleanTicketCategories(input) {
  return (Array.isArray(input) ? input : []).slice(0,20).map((x,i)=>({key:String(x.key||("cat_"+(i+1))).toLowerCase().replace(/[^a-z0-9_-]/g,"_").slice(0,40),label:String(x.label||"").trim().slice(0,100),description:String(x.description||"").trim().slice(0,100),emoji:String(x.emoji||"").trim().slice(0,32)})).filter(x=>x.label&&x.description);
}
const ticketPanelDefaults=[
{key:"militar",label:"Atendimento Militar",title:"Atendimento Militar",description:"Dúvidas sobre patentes, treinamentos, recrutamento e rotina militar.",categories:[{key:"patentes",label:"Patentes e promoções",description:"Dúvidas sobre promoção, rebaixamento ou patente não atualizada.",emoji:"🎖️"},{key:"treinamento",label:"Treinamentos",description:"Dúvidas sobre treinamentos, cursos e capacitações.",emoji:"📋"},{key:"recrutamento",label:"Recrutamento",description:"Ajuda com alistamento, recrutamento e entrada no grupo.",emoji:"🪖"},{key:"divisao",label:"Divisões",description:"Solicitações e dúvidas sobre divisões e transferências.",emoji:"🏅"}]},
{key:"ouvidoria",label:"Ouvidoria",title:"Ouvidoria e denúncias",description:"Use este espaço para relatar situações à administração com discrição.",categories:[{key:"denuncia",label:"Denúncia",description:"Relatar uma situação envolvendo um membro ou militar.",emoji:"📢"},{key:"abuso",label:"Abuso de autoridade",description:"Relatar possível abuso de autoridade ou conduta inadequada.",emoji:"⚖️"},{key:"recurso",label:"Recurso de punição",description:"Solicitar revisão de uma punição ou decisão administrativa.",emoji:"📝"},{key:"reclamacao",label:"Reclamação",description:"Registrar uma reclamação ou pedir análise da administração.",emoji:"📨"}]},
{key:"suporte",label:"Suporte Geral",title:"Suporte e solicitações",description:"Peça ajuda com o site, Discord, Roblox ou outros assuntos.",categories:[{key:"tecnico",label:"Problema técnico",description:"Relatar erro no site, Discord, Roblox ou sincronização.",emoji:"🛠️"},{key:"acesso",label:"Acesso e conta",description:"Ajuda com acesso, autenticação ou integração de contas.",emoji:"🔐"},{key:"sugestao",label:"Sugestão",description:"Enviar uma ideia para melhorar a comunidade.",emoji:"💡"},{key:"outros",label:"Outros assuntos",description:"Para assuntos que não se encaixam nas opções anteriores.",emoji:"💬"}]}
];
function cleanTicketPanels(input) {
 const source=Array.isArray(input)?input:[];
 return ticketPanelDefaults.map(base=>{const item=source.find(x=>x&&x.key===base.key)||{};return {key:base.key,label:base.label,title:String(item.title||base.title).trim().slice(0,256),description:String(item.description||base.description).trim().slice(0,3000),panelChannelId:String(item.panelChannelId||"").trim(),parentCategoryId:String(item.parentCategoryId||"").trim(),categories:cleanTicketCategories(item.categories&&item.categories.length?item.categories:base.categories)};});
}
async function getTicketPanelConfig(guildId,panelKey) {
 const base=await getTicketConfig(guildId);if(!base)return null;
 const panel=cleanTicketPanels(base.panels).find(x=>x.key===panelKey);if(!panel)return null;
 const legacy=!Array.isArray(base.panels)||!base.panels.length;
 return {...base,panel_key:panel.key,panel_label:panel.label,panel_title:legacy&&panelKey==="militar"?(base.panel_title||panel.title):panel.title,panel_description:legacy&&panelKey==="militar"?(base.panel_description||panel.description):panel.description,panel_channel_id:panel.panelChannelId||(legacy&&panelKey==="militar"?base.panel_channel_id:""),parent_category_id:panel.parentCategoryId||(legacy&&panelKey==="militar"?base.parent_category_id:""),categories:legacy&&panelKey==="militar"&&Array.isArray(base.categories)&&base.categories.length?cleanTicketCategories(base.categories):panel.categories};
}
async function handleTicketInteraction(i) {
  if(!i.guildId||!i.guild)return;
  if(i.isStringSelectMenu()&&(i.customId==="eb_ticket_select"||i.customId.startsWith("eb_ticket_select:"))){
    await i.deferReply({ephemeral:true});
    try{
      const baseCfg=await getTicketConfig(i.guildId);if(!baseCfg)throw Error("Sistema de tickets não configurado.");
      const panelKey=i.customId.includes(":")?i.customId.split(":")[1]:"militar";
      const cfg=await getTicketPanelConfig(i.guildId,panelKey)||baseCfg;
      const cat=cleanTicketCategories(cfg.categories).find(x=>x.key===i.values[0]);if(!cat)throw Error("Categoria inválida.");
      const existing=await databasePool.query("SELECT channel_id FROM discord_tickets WHERE guild_id=$1 AND opener_id=$2 AND status='open' LIMIT 1",[i.guildId,i.user.id]);
      if(existing.rowCount){const old=await i.guild.channels.fetch(existing.rows[0].channel_id).catch(()=>null);if(old)throw Error("Você já tem um ticket aberto: "+old.toString());}
      const parent=await i.guild.channels.fetch(cfg.parent_category_id).catch(()=>null);if(!parent||parent.type!==ChannelType.GuildCategory)throw Error("Categoria de tickets não encontrada.");
      const me=i.guild.members.me||await i.guild.members.fetchMe();
      const overwrites=[
        {id:i.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]},
        {id:i.user.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory,PermissionsBitField.Flags.AttachFiles]},
        {id:me.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory,PermissionsBitField.Flags.ManageChannels,PermissionsBitField.Flags.ManageMessages]}
      ];
      if(cfg.support_role_id&&await i.guild.roles.fetch(cfg.support_role_id).catch(()=>null))overwrites.push({id:cfg.support_role_id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
      const name=("ticket-"+i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-")).slice(0,90);
      const channel=await i.guild.channels.create({name,type:ChannelType.GuildText,parent:parent.id,permissionOverwrites:overwrites,topic:"Ticket de "+i.user.tag+" · "+cat.label,reason:"Abertura de ticket"});
      try{await databasePool.query("INSERT INTO discord_tickets (channel_id,guild_id,opener_id,category_key,category_label,ticket_title,ticket_details) VALUES ($1,$2,$3,$4,$5,$6,$7)",[channel.id,i.guildId,i.user.id,cat.key,cat.label,cat.label,cat.description]);}catch(e){await channel.delete().catch(()=>{});throw e;}
      const embed=new EmbedBuilder().setColor(0xc5a65e).setTitle("ATENDIMENTO · "+cat.label).setDescription(cat.description+"\n\n**Solicitante:** "+i.user.toString()+"\n**Responsável:** Aguardando claim\n**Status:** Aberto").setFooter({text:"Exército Brasileiro · Central de Atendimento"}).setTimestamp();
      const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("eb_ticket_claim").setLabel("Assumir").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("eb_ticket_edit").setLabel("Editar").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("eb_ticket_close").setLabel("Fechar").setStyle(ButtonStyle.Danger));
      await channel.send({content:i.user.toString()+(cfg.support_role_id?" <@&"+cfg.support_role_id+">":""),embeds:[embed],components:[row]});
      await i.editReply({content:"Ticket criado: "+channel.toString()});
    }catch(e){await i.editReply({content:e.message||"Não foi possível abrir o ticket."});}
    return;
  }
  if(i.isButton()&&["eb_ticket_claim","eb_ticket_edit","eb_ticket_close","eb_ticket_reopen"].includes(i.customId)){
    const q=await databasePool.query("SELECT * FROM discord_tickets WHERE channel_id=$1 AND guild_id=$2 LIMIT 1",[i.channelId,i.guildId]);
    const t=q.rows[0];if(!t)return i.reply({content:"Canal não registrado como ticket.",ephemeral:true});
    const cfg=await getTicketConfig(i.guildId),opener=t.opener_id===i.user.id;
    const staff=Boolean((cfg&&cfg.support_role_id&&(Array.isArray(i.member.roles)?i.member.roles.includes(cfg.support_role_id):i.member.roles?.cache?.has(cfg.support_role_id)))||i.memberPermissions?.has(PermissionsBitField.Flags.ManageChannels));
    if(i.customId==="eb_ticket_claim"){
      if(!staff)return i.reply({content:"Somente a equipe pode assumir tickets.",ephemeral:true});
      if(t.status!=="open")return i.reply({content:"Ticket fechado.",ephemeral:true});
      if(t.claimed_by&&t.claimed_by!==i.user.id)return i.reply({content:"Este ticket já foi assumido.",ephemeral:true});
      await databasePool.query("UPDATE discord_tickets SET claimed_by=$1 WHERE channel_id=$2",[i.user.id,i.channelId]);
      const e=EmbedBuilder.from(i.message.embeds[0]);e.setDescription(String(e.data.description||"").replace(/\*\*Responsável:\*\*.*(\n|$)/,"**Responsável:** "+i.user.toString()+"$1"));return i.update({embeds:[e]});
    }
    if(i.customId==="eb_ticket_edit"){
      if(!staff&&!opener)return i.reply({content:"Você não pode editar este ticket.",ephemeral:true});
      if(t.status!=="open")return i.reply({content:"Reabra o ticket antes de editar.",ephemeral:true});
      const m=new ModalBuilder().setCustomId("eb_ticket_edit:"+i.channelId).setTitle("Editar ticket");
      m.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Título").setStyle(TextInputStyle.Short).setMaxLength(90).setRequired(true).setValue(t.ticket_title||t.category_label)),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("details").setLabel("Descrição").setStyle(TextInputStyle.Paragraph).setMaxLength(900).setRequired(true).setValue(t.ticket_details||"")));
      return i.showModal(m);
    }
    if(i.customId==="eb_ticket_close"){
      if(!staff&&!opener)return i.reply({content:"Você não pode fechar este ticket.",ephemeral:true});
      if(t.status==="closed")return i.reply({content:"Este ticket já está fechado.",ephemeral:true});
      await i.channel.permissionOverwrites.edit(t.opener_id,{SendMessages:false}).catch(()=>{});
      await i.channel.setName(("fechado-"+i.channel.name).slice(0,95)).catch(()=>{});
      await databasePool.query("UPDATE discord_tickets SET status='closed',closed_at=NOW() WHERE channel_id=$1",[i.channelId]);
      return i.reply({content:"Ticket fechado por "+i.user.toString()+".",components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("eb_ticket_reopen").setLabel("Reabrir ticket").setStyle(ButtonStyle.Primary))]});
    }
    if(i.customId==="eb_ticket_reopen"){
      if(!staff)return i.reply({content:"Somente a equipe pode reabrir tickets.",ephemeral:true});
      if(t.status!=="closed")return i.reply({content:"Este ticket já está aberto.",ephemeral:true});
      await i.channel.permissionOverwrites.edit(t.opener_id,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true}).catch(()=>{});
      await i.channel.setName(i.channel.name.replace(/^fechado-/,"").slice(0,95)).catch(()=>{});
      await databasePool.query("UPDATE discord_tickets SET status='open',closed_at=NULL WHERE channel_id=$1",[i.channelId]);
      const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("eb_ticket_claim").setLabel("Assumir").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("eb_ticket_edit").setLabel("Editar").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("eb_ticket_close").setLabel("Fechar").setStyle(ButtonStyle.Danger));
      return i.reply({content:"Ticket reaberto por "+i.user.toString()+".",components:[row]});
    }
  }
  if(i.isModalSubmit()&&i.customId.startsWith("eb_ticket_edit:")){
    const channelId=i.customId.split(":")[1],q=await databasePool.query("SELECT * FROM discord_tickets WHERE channel_id=$1 AND guild_id=$2 LIMIT 1",[channelId,i.guildId]),t=q.rows[0];
    if(!t||t.status!=="open")return i.reply({content:"Ticket não encontrado ou fechado.",ephemeral:true});
    const cfg=await getTicketConfig(i.guildId),staff=Boolean((cfg&&cfg.support_role_id&&(Array.isArray(i.member.roles)?i.member.roles.includes(cfg.support_role_id):i.member.roles?.cache?.has(cfg.support_role_id)))||i.memberPermissions?.has(PermissionsBitField.Flags.ManageChannels));
    if(t.opener_id!==i.user.id&&!staff)return i.reply({content:"Você não pode editar este ticket.",ephemeral:true});
    const title=i.fields.getTextInputValue("title").trim(),details=i.fields.getTextInputValue("details").trim();if(!title||!details)return i.reply({content:"Preencha todos os campos.",ephemeral:true});
    await databasePool.query("UPDATE discord_tickets SET ticket_title=$1,ticket_details=$2 WHERE channel_id=$3",[title,details,channelId]);
    await i.channel.setTopic(("Ticket · "+title+" · "+i.user.tag).slice(0,1024)).catch(()=>{});
    const e=new EmbedBuilder().setColor(0xc5a65e).setTitle("ATENDIMENTO · "+title).setDescription(details+"\n\n**Solicitante:** <@"+t.opener_id+">\n**Responsável:** "+(t.claimed_by?"<@"+t.claimed_by+">":"Aguardando claim")+"\n**Status:** Aberto").setFooter({text:"Exército Brasileiro · Central de Atendimento"}).setTimestamp();
    await i.reply({content:"Ticket atualizado."});await i.channel.send({embeds:[e]});
  }
}


app.get("/api/painel/tickets/servidores",requireAuth,requireRoleManagerOwner,(_req,res)=>{
  if(!discordBot||!discordBot.isReady())return res.status(503).json({error:"O bot Discord está offline."});
  res.set("Cache-Control","no-store");res.json({servers:discordBot.guilds.cache.map(g=>({id:g.id,name:g.name}))});
});
app.get("/api/painel/tickets/config",requireAuth,requireRoleManagerOwner,async(req,res)=>{
  try{const c=await getTicketConfig(req.query.guildId);const panels=c?cleanTicketPanels(c.panels).map((p,i)=>({...p,...(!Array.isArray(c.panels)||!c.panels.length)&&i===0?{title:c.panel_title||p.title,description:c.panel_description||p.description,panelChannelId:c.panel_channel_id||"",parentCategoryId:c.parent_category_id||"",categories:cleanTicketCategories(c.categories).length?cleanTicketCategories(c.categories):p.categories}:{}})):[];res.set("Cache-Control","no-store");res.json({config:c?{...c,panels}:null});}catch(e){res.status(400).json({error:e.message});}
});
app.post("/api/painel/tickets/config",requireAuth,requireRoleManagerOwner,rateLimit("ticket-config-save",20,60000),async(req,res)=>{
 try{
  if(!discordBot||!discordBot.isReady())throw Error("Bot Discord offline.");await requireDatabase();
  const id=String(req.body?.guildId||"");if(!/^\d{17,20}$/.test(id))throw Error("ID de servidor inválido.");
  const guild=await discordBot.guilds.fetch(id),roleId=String(req.body?.supportRoleId||"");
  if(roleId&&!await guild.roles.fetch(roleId).catch(()=>null))throw Error("Cargo de atendimento não encontrado.");
  const panels=cleanTicketPanels(req.body?.panels);
  for(const panel of panels){
   if(!/^\d{17,20}$/.test(panel.panelChannelId)||!/^\d{17,20}$/.test(panel.parentCategoryId))throw Error("Preencha o canal de publicação e a categoria de tickets de "+panel.label+".");
   const channel=await guild.channels.fetch(panel.panelChannelId),parent=await guild.channels.fetch(panel.parentCategoryId);
   if(!channel||channel.type!==ChannelType.GuildText)throw Error("Canal de publicação inválido em "+panel.label+".");
   if(!parent||parent.type!==ChannelType.GuildCategory)throw Error("Categoria de tickets inválida em "+panel.label+".");
   if(!panel.title||!panel.description||!panel.categories.length)throw Error("Preencha o embed e ao menos uma opção em "+panel.label+".");
   if(new Set(panel.categories.map(x=>x.key)).size!==panel.categories.length)throw Error("Há opções repetidas em "+panel.label+".");
  }
  const first=panels[0];
  await databasePool.query("INSERT INTO discord_ticket_configs (guild_id,panel_channel_id,parent_category_id,support_role_id,panel_title,panel_description,categories,panels,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,NOW()) ON CONFLICT (guild_id) DO UPDATE SET panel_channel_id=EXCLUDED.panel_channel_id,parent_category_id=EXCLUDED.parent_category_id,support_role_id=EXCLUDED.support_role_id,panel_title=EXCLUDED.panel_title,panel_description=EXCLUDED.panel_description,categories=EXCLUDED.categories,panels=EXCLUDED.panels,updated_at=NOW()",[id,first.panelChannelId,first.parentCategoryId,roleId,first.title,first.description,JSON.stringify(first.categories),JSON.stringify(panels)]);
  res.json({success:true,message:"Os três painéis e suas categorias foram salvos."});
 }catch(e){res.status(400).json({error:e.message||"Falha ao salvar."});}
});
app.post("/api/painel/tickets/publicar",requireAuth,requireRoleManagerOwner,rateLimit("ticket-panel-publish",20,60000),async(req,res)=>{
 try{
  const guildId=String(req.body?.guildId||""),panelKey=String(req.body?.panelKey||"");
  const keys=panelKey?[panelKey]:ticketPanelDefaults.map(x=>x.key),published=[];
  for(const key of keys){
   const c=await getTicketPanelConfig(guildId,key);if(!c)throw Error("Salve a configuração dos tickets primeiro.");
   if(!c.panel_channel_id||!c.parent_category_id)throw Error("Configure o canal e a categoria de "+c.panel_label+".");
   const guild=await discordBot.guilds.fetch(c.guild_id),channel=await guild.channels.fetch(c.panel_channel_id);
   if(!channel||channel.type!==ChannelType.GuildText)throw Error("Canal de publicação indisponível em "+c.panel_label+".");
   const cats=cleanTicketCategories(c.categories);if(!cats.length)throw Error("Adicione opções em "+c.panel_label+".");
   const embed=new EmbedBuilder().setColor(0xc5a65e).setTitle(c.panel_title).setDescription(c.panel_description).setFooter({text:"Exército Brasileiro · "+c.panel_label}).setTimestamp();
   const menu=new StringSelectMenuBuilder().setCustomId("eb_ticket_select:"+key).setPlaceholder("Escolha o assunto do atendimento").addOptions(cats.map(x=>({label:x.label,description:x.description,value:x.key,...(x.emoji?{emoji:{name:x.emoji}}:{})})));
   await channel.send({embeds:[embed],components:[new ActionRowBuilder().addComponents(menu)]});published.push("#"+channel.name+" ("+c.panel_label+")");
  }
  res.json({success:true,message:"Painel(is) publicado(s): "+published.join(", ")+"."});
 }catch(e){res.status(400).json({error:e.message||"Falha ao publicar."});}
});
app.get("/painel/ticket",requireAuth,requireRoleManagerOwner,(_req,res)=>{
  const content=fs.readFileSync(require("path").join(__dirname,"ticket.html"),"utf8");renderDashboard(res,content,"Tickets");
});

app.get("/painel", requireAuth, requireRoleManagerOwner, (_req, res) => {
  const content = fs.readFileSync(require("path").join(__dirname, "painel.html"), "utf8");
  renderDashboard(res, content, "Painel");
});

app.get("/inicio", requireAuth, (req, res) => renderDashboard(res, `<h1 class="page-title"><span class="home-icon">⌂</span>Início</h1><div class="underline"></div><section class="home-layout"><article class="welcome home-profile"><div class="welcome-avatar"><span id="welcome-fallback">?</span><img id="welcome-avatar" alt="Avatar do jogador"></div><div class="home-profile-info"><span class="home-profile-label">PERFIL DO PERSONAGEM</span><h2 id="welcome-name">Carregando...</h2><p id="welcome-rank">Consultando grupo...</p></div></article><article class="welcome" style="display:block;min-height:0"><div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap"><div><h2 style="margin:0 0 7px">Vinculação do Discord</h2><p id="discord-link-status">Verificando vínculo...</p></div><div style="display:flex;gap:10px;flex-wrap:wrap"><a class="home-shortcut" id="discord-link-button" href="/auth/discord/iniciar" style="min-width:190px;justify-content:center">Vincular Discord</a><button class="home-shortcut" id="discord-sync-button" type="button" style="min-width:190px;justify-content:center;display:none;border:0;cursor:pointer">Sincronizar patente</button></div></div></article><div class="home-content"><nav class="home-shortcuts" aria-label="Acessos rápidos"><a class="home-shortcut" href="/regras"><span class="shortcut-icon">☷</span><span><strong>Regras</strong><small>Consulte as normas do Exército</small></span><span class="shortcut-arrow">›</span></a><a class="home-shortcut" href="/discord"><span class="shortcut-icon">◉</span><span><strong>Discord</strong><small>Acesse a comunidade oficial</small></span><span class="shortcut-arrow">›</span></a><a class="home-shortcut" href="/hierarquia"><span class="shortcut-icon">♧</span><span><strong>Hierarquia</strong><small>Consulte as patentes do grupo</small></span><span class="shortcut-arrow">›</span></a></nav><nav class="home-legal-links" aria-label="Informações legais"><a class="home-legal-card" href="/termos"><span class="legal-card-icon">§</span><span><strong>Termos de Serviço</strong><small>Leia as condições de uso do portal</small></span><span class="shortcut-arrow">›</span></a><a class="home-legal-card" href="/privacidade"><span class="legal-card-icon">◇</span><span><strong>Política de Privacidade</strong><small>Saiba como os dados são tratados</small></span><span class="shortcut-arrow">›</span></a></nav></div></section>`, "Início", String(req.robloxSession.username || "").toLowerCase() === ROLE_MANAGER_OWNER_USERNAME));

app.get("/hierarquia", requireAuth, (_req, res) => renderDashboard(res, `<h1 class="page-title"><span class="home-icon">♧</span>Hierarquia</h1><div class="underline"></div><section class="hierarchy-hero"><div><h2>Exército Brasileiro</h2><p>Hierarquia militar(Não inclui juridicos).</p></div><div class="your-rank" id="your-rank">Sua patente: carregando...</div></section><div id="hierarchy-sections" class="hierarchy-sections"><p class="hierarchy-loading">Carregando hierarquia pública do grupo...</p></div><a class="group-link" href="${ROBLOX_GROUP_URL}" target="_blank" rel="noopener noreferrer">Abrir grupo oficial da Roblox ↗</a>`, "Hierarquia"));

app.get(["/discord", "/regras", "/entregar", "/logs", "/punicao"], requireAuth, (_req, res) => {
  renderDashboard(res, `<h1 class="page-title"><span class="home-icon">⌂</span>Início</h1><div class="underline"></div><section class="grid"><article class="welcome"><div class="welcome-avatar"><span id="welcome-fallback">?</span><img id="welcome-avatar" alt=""></div><div><h2 id="welcome-name">Carregando...</h2><p id="welcome-rank">Consultando grupo...</p></div></article><a class="hierarchy-card" href="/hierarquia"><strong>Hierarquia</strong><span>Ver patentes e divisões do grupo</span></a></section>`, "Início");
});

app.get(["/entra-roblox", "/entrar-roblox"], (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0b100e"><title>Entrar com Roblox | Quartel Geral</title>${publicNavigationStyles}<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;color:#eef5f0;background:radial-gradient(ellipse at 50% 35%,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}.page-center{flex:1;padding:28px;display:grid;place-items:center}.auth-card{width:min(100%,560px);padding:clamp(26px,6vw,48px);border:1px solid #ffffff1b;border-radius:24px;background:linear-gradient(145deg,#17241de8,#101713f5);box-shadow:0 24px 80px #0007}.brand-mark{width:52px;height:52px;display:grid;place-items:center;margin-bottom:28px;border:1px solid #44f59b88;border-radius:16px;color:#42f59b;background:#42f59b12;font-size:22px;font-weight:900}.eyebrow{margin:0 0 10px;color:#42f59b;font-size:11px;font-weight:800;letter-spacing:3px;text-transform:uppercase}h1{margin:0;color:#f2f7f3;font-size:clamp(30px,7vw,42px);line-height:1.12}.lead{margin:13px 0 28px;color:#aab8af;font-size:15px;line-height:1.6}.options{display:grid;gap:13px}.option{display:flex;align-items:center;gap:15px;width:100%;min-height:78px;padding:15px 18px;border:1px solid #ffffff20;border-radius:15px;color:#eff8f2;background:#ffffff08;text-align:left;text-decoration:none;cursor:pointer;transition:.18s}.option:hover{transform:translateY(-2px);border-color:#42f59b88;background:#42f59b0d}.option.primary{border-color:#42f59b;background:linear-gradient(120deg,#49f5a0,#19bf6b);color:#07140d;box-shadow:0 10px 28px #18d87527}.option.primary:hover{filter:brightness(1.08)}.option-icon{width:44px;height:44px;display:grid;place-items:center;flex:0 0 44px;border-radius:12px;background:#07140d15;font-size:20px;font-weight:900}.option:not(.primary) .option-icon{color:#42f59b;background:#42f59b12}.option-copy{display:grid;gap:4px}.option-title{font-size:16px;font-weight:800}.option-description{opacity:.72;font-size:13px}.arrow{margin-left:auto;font-size:22px}.notice{min-height:20px;margin:16px 0 0;color:#ffcf80;font-size:13px;line-height:1.5}.back{display:inline-flex;gap:9px;margin-top:25px;color:#aebbb3;font-size:14px;font-weight:700;text-decoration:none}.back:hover{color:#42f59b}@media(max-width:480px){.page-center{padding:16px}.auth-card{padding:26px 21px}.option{min-height:72px;padding:13px}}</style></head><body>${publicNavigation}<div class="page-center"><main class="auth-card"><div class="brand-mark" aria-hidden="true">EB</div><p class="eyebrow">Portal oficial · Quartel Geral</p><h1>Entrar com Roblox</h1><p class="lead">Escolha uma opção para continuar para sua conta. A verificação pela bio não pede sua senha.</p><div class="options"><a class="option primary" id="roblox-login" href="/auth/roblox/iniciar"><span class="option-icon" aria-hidden="true">↗</span><span class="option-copy"><span class="option-title">Entrar com Roblox</span><span class="option-description">Login oficial da Roblox</span></span><span class="arrow">›</span></a><a class="option" href="/roblox-entrar/entrar-pela-bio"><span class="option-icon" aria-hidden="true">✓</span><span class="option-copy"><span class="option-title">Entrar pela bio</span><span class="option-description">Verifique seu perfil usando um código temporário</span></span><span class="arrow">›</span></a></div><p id="notice" class="notice" aria-live="polite"></p><a class="back" href="/">← Voltar ao portal</a></main></div><script>try{localStorage.removeItem("ebSavedRobloxAccounts")}catch(_error){}</script>${publicFooter}</body></html>`);
});

app.get("/roblox-entrar/entrar-pela-bio", (_req, res) => {
  res.send(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0b100e"><title>Entrar pela bio | Quartel Geral</title>${publicNavigationStyles}<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;color:#eef5f0;background:radial-gradient(ellipse at 50% 35%,#183328 0%,#101a16 48%,#0b100e 100%);font-family:Arial,Helvetica,sans-serif}.page-center{flex:1;padding:26px;display:grid;place-items:center}.auth-card{width:min(100%,760px);padding:clamp(24px,5vw,44px);border:1px solid #ffffff1b;border-radius:24px;background:linear-gradient(145deg,#17241def,#101713f7);box-shadow:0 24px 80px #0007}.brand-row{display:flex;align-items:center;gap:13px;margin-bottom:27px}.brand-mark{width:46px;height:46px;display:grid;place-items:center;border:1px solid #44f59b88;border-radius:14px;color:#42f59b;background:#42f59b12;font-weight:900}.brand-caption{color:#42f59b;font-size:11px;font-weight:800;letter-spacing:2.6px;text-transform:uppercase}.brand-subcaption{margin-top:5px;color:#7f9186;font-size:12px}.eyebrow{margin:0 0 9px;color:#42f59b;font-size:11px;font-weight:800;letter-spacing:3px;text-transform:uppercase}h1{margin:0;font-size:clamp(32px,6vw,46px);line-height:1.12}.intro{max-width:640px;margin:13px 0 28px;color:#aebbb3;font-size:15px;line-height:1.65}.form-label{display:block;margin-bottom:10px;font-size:14px;font-weight:800}.label-note{display:block;margin-top:5px;color:#85948b;font-size:12px;font-weight:400}.username-row{display:flex;gap:10px;width:min(100%,620px)}input{width:100%;min-width:0;padding:14px 16px;border:1px solid #43554a;border-radius:12px;outline:none;color:#f3f7f4;background:#0b100e99;font:inherit}input::placeholder{color:#728078}input:focus{border-color:#42f59b;box-shadow:0 0 0 3px #42f59b20}.button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:49px;padding:12px 20px;border:1px solid #42f59b;border-radius:12px;color:#07140d;background:linear-gradient(135deg,#49f5a0,#17bd69);box-shadow:0 8px 22px #18d87524;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer;transition:transform .15s,filter .15s}.button:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.08)}.button:disabled{opacity:.62;cursor:wait}.profile-card{display:flex;align-items:center;gap:20px;width:min(100%,620px);margin-top:22px;padding:13px;border:1px solid #ffffff20;border-radius:17px;background:#ffffff08}.avatar-frame{width:132px;height:132px;flex:0 0 132px;display:grid;place-items:center;overflow:hidden;border:2px solid #27df83;border-radius:16px;background:#252e29;color:#a5b4aa;text-align:center;font-size:12px}.avatar-frame img{display:none;width:100%;height:100%;object-fit:cover}.profile-info{min-width:0}.profile-label{margin:0 0 5px;color:#9eaca3;font-size:12px;font-weight:700}.profile-name{margin:0 0 16px;overflow-wrap:anywhere;font-size:20px;font-weight:800}.code-label{margin:0 0 6px;color:#9eaca3;font-size:12px;font-weight:700}.code-display{margin:0;color:#42f59b;font-size:clamp(16px,3vw,20px);font-weight:900;letter-spacing:.7px;overflow-wrap:anywhere}.steps{display:none;width:min(100%,620px);margin-top:16px;padding:17px;border:1px solid #ffffff15;border-left:3px solid #42f59b;border-radius:12px;background:#ffffff07}.steps p{margin:0 0 14px;color:#b6c2ba;font-size:13px;line-height:1.6}.verify-row{display:flex;flex-wrap:wrap;gap:10px}.button.secondary{color:#eaf5ee;border-color:#ffffff30;background:#ffffff0a;box-shadow:none}.message{min-height:22px;margin:12px 0 0;color:#aebbb3;font-size:13px;line-height:1.5}.message.error{color:#ffaaa5}.message.success{color:#42f59b}.redirect-status{display:none;align-items:center;gap:10px;margin-top:13px;color:#42f59b;font-size:14px;font-weight:800}.redirect-status.visible{display:flex}.spinner{width:18px;height:18px;border:2px solid #42f59b44;border-top-color:#42f59b;border-radius:50%;animation:spin .75s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.back{display:inline-flex;align-items:center;gap:8px;margin-top:22px;color:#aebbb3;font-size:13px;font-weight:700;text-decoration:none}.back:hover{color:#42f59b}@media(max-width:520px){.page-center{padding:14px}.auth-card{padding:23px 18px;border-radius:19px}.username-row{flex-direction:column}.username-row .button{width:100%}.profile-card{align-items:flex-start;gap:13px}.avatar-frame{width:96px;height:96px;flex-basis:96px}.profile-name{font-size:17px;margin-bottom:13px}.steps{padding:14px}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}</style></head><body>${publicNavigation}<div class="page-center"><main class="auth-card"><div class="brand-row"><div class="brand-mark" aria-hidden="true">EB</div><div><div class="brand-caption">Portal oficial</div><div class="brand-subcaption">Quartel Geral · Verificação Roblox</div></div></div><p class="eyebrow">Acesso seguro</p><h1>Entrar pela bio</h1><p class="intro">Informe seu nome de usuário Roblox. Vamos mostrar seu avatar e gerar um código temporário para você colocar na bio pública. Não pedimos senha, cookie nem código de autenticação.</p><form id="username-form"><label class="form-label" for="username">Nome de usuário Roblox<span class="label-note">Use seu usuário, não o nome de exibição.</span></label><div class="username-row"><input id="username" name="username" type="text" placeholder="@usuario" autocomplete="off" maxlength="21" required><button class="button" id="lookup-button" type="submit"><span aria-hidden="true">⌕</span>Verificar perfil</button></div></form><section id="profile-card" class="profile-card" aria-label="Perfil Roblox" hidden><div class="avatar-frame"><span id="avatar-placeholder">O avatar aparecerá aqui</span><img id="avatar" alt="Avatar Roblox"></div><div class="profile-info"><p class="profile-label">Nick no Roblox</p><p id="profile-name" class="profile-name"></p><p class="code-label">Código para a bio</p><p id="bio-code" class="code-display"></p></div></section><section id="steps" class="steps"><p>Copie o código, adicione-o à bio pública do seu perfil Roblox e volte para confirmar. O código expira em 10 minutos.</p><div class="verify-row"><button class="button secondary" id="copy-button" type="button">Copiar código</button><button class="button" id="verify-bio-button" type="button">Verificar bio</button></div></section><p id="message" class="message" role="status" aria-live="polite"></p><div id="redirect-status" class="redirect-status" role="status" aria-live="polite"><span class="spinner" aria-hidden="true"></span><span>Redirecionando...</span></div><a class="back" href="/entrar-roblox">← Voltar</a></main></div>${publicFooter}<script>
const form=document.getElementById("username-form"),lookupButton=document.getElementById("lookup-button"),verifyButton=document.getElementById("verify-bio-button"),message=document.getElementById("message");let activeUserId=null,activeCode=null,activeUsername=null,activeAvatarUrl=null;function showMessage(text,type){message.textContent=text;message.className="message"+(type?" "+type:"")}form.addEventListener("submit",async event=>{event.preventDefault();lookupButton.disabled=true;lookupButton.textContent="Consultando...";showMessage("Consultando o perfil público da Roblox...");document.getElementById("steps").style.display="none";document.getElementById("profile-card").hidden=true;document.getElementById("redirect-status").classList.remove("visible");activeUserId=null;activeCode=null;try{const response=await fetch("/api/roblox/bio/iniciar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:document.getElementById("username").value})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Não foi possível consultar esse perfil.");activeUserId=String(result.userId);activeCode=result.code;activeUsername=result.username;activeAvatarUrl=result.avatarUrl;document.getElementById("profile-name").textContent="@"+result.username;document.getElementById("bio-code").textContent=result.code;document.getElementById("profile-card").hidden=false;document.getElementById("steps").style.display="block";const avatar=document.getElementById("avatar"),placeholder=document.getElementById("avatar-placeholder");avatar.onload=()=>{avatar.style.display="block";placeholder.style.display="none"};avatar.onerror=()=>{avatar.style.display="none";placeholder.style.display="block";placeholder.textContent="Avatar indisponível"};avatar.src=result.avatarUrl||"";showMessage("Perfil encontrado. Confira se este é o seu avatar.")}catch(error){showMessage(error.message,"error")}finally{lookupButton.disabled=false;lookupButton.innerHTML="<span aria-hidden='true'>⌕</span>Verificar perfil"}});document.getElementById("copy-button").addEventListener("click",async()=>{if(!activeCode)return;try{await navigator.clipboard.writeText(activeCode);showMessage("Código copiado. Cole-o na bio pública do perfil Roblox.")}catch(_error){showMessage("Não foi possível copiar automaticamente. Selecione e copie o código exibido.")}});verifyButton.addEventListener("click",async()=>{if(!activeUserId||!activeCode){showMessage("Verifique seu usuário Roblox primeiro.","error");return}verifyButton.disabled=true;verifyButton.textContent="Verificando...";try{const response=await fetch("/api/roblox/bio/verificar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:activeUserId,code:activeCode})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Não foi possível verificar a bio.");try{const account={userId:result.userId,username:result.username||activeUsername,avatarUrl:result.avatarUrl||activeAvatarUrl,isGroupMember:result.isGroupMember,roleName:result.roleName,rank:result.rank};sessionStorage.setItem("ebVerifiedRoblox",JSON.stringify(account));}catch(_error){}showMessage(result.message+" Conta: @"+result.username,"success");document.getElementById("steps").style.display="none";document.getElementById("redirect-status").classList.add("visible");verifyButton.textContent="Verificado";window.setTimeout(()=>window.location.assign("/inicio"),1400)}catch(error){showMessage(error.message,"error");verifyButton.disabled=false;verifyButton.textContent="Verificar bio"}});
</script></body></html>`);
});

app.get("/sair", (req, res) => {
  const secure = req.secure || req.get("x-forwarded-proto") === "https";
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure, sameSite: "lax", path: "/" });
  res.redirect("/");
});

app.get("/privacidade", (_req, res) => {
  res.set("Cache-Control", "public, max-age=300");
  res.send(legalLayout("Política de Privacidade", `<h1>Política de Privacidade</h1><p class="updated">Última atualização: 7 de dezembro de 2026</p><div class="box"><p>O Bielzinho utiliza a autorização oficial da Roblox para confirmar sua identidade ao entrar no portal. Não pedimos senha Roblox e não recebemos sua senha por este serviço.</p></div><h2>Dados utilizados</h2><p>Ao autorizar o aplicativo, podemos receber, conforme as permissões concedidas pela Roblox:</p><ul><li>Identificador público da conta Roblox;</li><li>Nome de usuário e nome de exibição;</li><li>Imagem de perfil pública, quando disponível;</li><li>Informações públicas do perfil necessárias à experiência de acesso e à consulta da hierarquia do grupo.</li></ul><h2>Finalidade</h2><p>Os dados são usados para reconhecer o usuário, personalizar o painel e consultar o cargo público no grupo do Exército Brasileiro. O serviço não publica ações, mensagens ou alterações na conta Roblox do usuário.</p><h2>Armazenamento e sessão</h2><p>Os dados básicos da conta podem permanecer temporariamente no armazenamento da sessão do navegador para manter o acesso à área autenticada. O estado usado no fluxo OAuth é temporário e protegido no lado do servidor. Tokens e códigos não devem ser compartilhados.</p><h2>Compartilhamento</h2><p>Não vendemos dados pessoais. Informações podem ser processadas por provedores de infraestrutura necessários para hospedar o site e pelos serviços oficiais da Roblox durante a autenticação.</p><h2>Revogação e exclusão</h2><p>O usuário pode revogar o acesso nas configurações de aplicações autorizadas da Roblox. Para solicitar esclarecimentos ou exclusão de informações associadas ao portal, utilize o canal oficial da administração do grupo. Conservamos apenas os dados necessários ao funcionamento seguro do serviço e pelo menor período possível.</p><h2>Segurança</h2><p>O fluxo utiliza OAuth 2.0, estado aleatório, PKCE e HTTPS. Apesar das medidas de segurança, nenhuma transmissão pela internet é garantidamente livre de riscos.</p><h2>Contato</h2><p>Questões sobre privacidade devem ser enviadas aos administradores do Bielzinho por meio dos canais oficiais da comunidade.</p><p><a href="/termos">Consultar os Termos de Serviço</a></p>`));
});

app.get("/termos", (_req, res) => {
  res.set("Cache-Control", "public, max-age=300");
  res.send(legalLayout("Termos de Serviço", `<h1>Termos de Serviço</h1><p class="updated">Última atualização: 7 de dezembro de 2026</p><h2>Sobre o serviço</h2><p>O Bielzinho é um portal da comunidade do Exército Brasileiro no Roblox. Ele permite autenticação por Roblox, consulta à hierarquia pública e acesso às áreas informativas da comunidade.</p><h2>Uso permitido</h2><p>Você deve usar o serviço de forma lícita, respeitar os membros e as regras da comunidade e não tentar interferir no funcionamento do site, burlar controles de acesso ou usar dados de terceiros sem autorização.</p><h2>Conta Roblox</h2><p>Você é responsável pela segurança da sua conta Roblox e pelas ações realizadas nela. O Bielzinho nunca solicitará sua senha e não é responsável por uso indevido das credenciais da Roblox ou por alterações feitas diretamente na plataforma Roblox.</p><h2>Acesso e decisões administrativas</h2><p>Informações e funcionalidades exibidas no portal podem depender da autorização da liderança da comunidade. Páginas informativas não substituem comunicados oficiais, não representam automaticamente ações no grupo e não garantem patente, cargo ou participação.</p><h2>Disponibilidade</h2><p>O serviço pode ser alterado, interrompido ou indisponível por manutenção, falhas de provedores ou mudanças nas APIs da Roblox. Esforços razoáveis serão feitos para manter o portal funcionando, mas não é garantida disponibilidade contínua.</p><h2>Propriedade e conduta</h2><p>Você não poderá copiar ou explorar o serviço para fins fraudulentos. Conteúdo da comunidade deve seguir as regras aplicáveis da Roblox e da organização.</p><h2>Limitação de responsabilidade</h2><p>Dentro dos limites permitidos pela lei, o Bielzinho não se responsabiliza por perdas indiretas decorrentes do uso ou da impossibilidade de uso do serviço, nem por decisões ou políticas aplicadas pela Roblox ou pela liderança da comunidade.</p><h2>Alterações</h2><p>Os termos podem ser atualizados para refletir mudanças no serviço ou na legislação. A versão publicada nesta página será a referência vigente.</p><h2>Contato</h2><p>Em caso de dúvidas, utilize os canais oficiais da administração da comunidade.</p><p><a href="/privacidade">Consultar a Política de Privacidade</a></p>`));
});


app.listen(PORT, () => console.log(`Site disponível em http://localhost:${PORT}`));

if (process.env.DISCORD_TOKEN) {
  console.log("Discord: DISCORD_TOKEN encontrado; iniciando conexão...");
  discordBot = new Client({ intents: [GatewayIntentBits.Guilds] });
  discordBot.on(Events.Error, (error) => {
    console.error("Discord: erro do cliente:", error.message);
  });
  discordBot.on("shardError", (error) => {
    console.error("Discord: erro na conexão Gateway:", error.message);
  });
  discordBot.on("warn", (message) => {
    console.warn("Discord:", message);
  });
  discordBot.on(Events.InteractionCreate, i => { handleTicketInteraction(i).catch(e => { console.error("Tickets:",e.message); if(i.isRepliable()&&!i.replied&&!i.deferred)i.reply({content:"Falha ao processar o ticket.",ephemeral:true}).catch(()=>{}); }); });
  discordBot.once(Events.ClientReady, (client) => {
    console.log(`Bot conectado como ${client.user.tag}`);
    console.log("Sincronização automática periódica desativada; os cargos serão atualizados por ação manual ou alteração de patente pelo site.");
  });
  discordBot.login(process.env.DISCORD_TOKEN).then(() => {
    console.log("Discord: solicitação de login aceita; aguardando ClientReady.");
  }).catch((error) => {
    console.error("Discord: falha no login:", error.message);
  });
} else {
  console.log("DISCORD_TOKEN não configurado; o site iniciará sem o bot.");
}
