"use strict";

// API privada do portal para o Roblox Studio.
// Autenticação por chave (header x-api-key), com escopos e limite por chave.

const crypto = require("crypto");
const express = require("express");

const KEY_PREFIX = "ebk_";
const VALID_SCOPES = ["member:read", "presence:write", "rank:write", "punish:write", "events:write"];

function hashKey(raw) {
  return crypto.createHash("sha256").update(String(raw)).digest("hex");
}

function generateRawKey() {
  return KEY_PREFIX + crypto.randomBytes(32).toString("base64url");
}

module.exports = function createStudioApi(deps) {
  const {
    databasePool,
    requireDatabase,
    getGroupMembership,
    getGroupRoles,
    setRobloxGroupRole,
    removeRobloxGroupMember,
    banRobloxGroupMember,
    syncLinkedDiscordAccountAfterRankChange,
    sendDiscordLog,
  } = deps;

  const router = express.Router();
  const buckets = new Map();

  async function ensureSchema() {
    if (!databasePool) throw new Error("DATABASE_URL não configurada.");
    await requireDatabase();
    await databasePool.query(`CREATE TABLE IF NOT EXISTS studio_api_keys (
      id BIGSERIAL PRIMARY KEY,
      label VARCHAR(80) NOT NULL DEFAULT '',
      key_hash VARCHAR(64) NOT NULL UNIQUE,
      key_preview VARCHAR(24) NOT NULL DEFAULT '',
      scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_by VARCHAR(100) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_used_at TIMESTAMPTZ,
      revoked_at TIMESTAMPTZ
    )`);
    await databasePool.query(`CREATE TABLE IF NOT EXISTS studio_presence (
      roblox_user_id VARCHAR(32) PRIMARY KEY,
      username VARCHAR(100) NOT NULL DEFAULT '',
      server_job_id VARCHAR(64) NOT NULL DEFAULT '',
      place_id VARCHAR(32) NOT NULL DEFAULT '',
      last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await databasePool.query("CREATE INDEX IF NOT EXISTS idx_studio_presence_seen ON studio_presence (last_seen DESC)");
    await databasePool.query(`CREATE TABLE IF NOT EXISTS studio_events (
      id BIGSERIAL PRIMARY KEY,
      event_type VARCHAR(40) NOT NULL,
      roblox_user_id VARCHAR(32) NOT NULL DEFAULT '',
      actor VARCHAR(100) NOT NULL DEFAULT '',
      api_key_id BIGINT,
      payload JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await databasePool.query("CREATE INDEX IF NOT EXISTS idx_studio_events_created ON studio_events (created_at DESC)");
  }

  const schemaReady = ensureSchema();
  schemaReady.catch((error) => console.error("API do Studio: falha ao preparar o schema:", error.message));

  function rateLimit(max, windowMs) {
    return (req, res, next) => {
      const keyId = req.apiKey ? req.apiKey.id : "anon";
      const now = Date.now();
      const bucket = buckets.get(keyId);
      if (!bucket || bucket.resetAt <= now) {
        buckets.set(keyId, { count: 1, resetAt: now + windowMs });
        return next();
      }
      bucket.count += 1;
      if (bucket.count > max) {
        res.set("Retry-After", String(Math.ceil((bucket.resetAt - now) / 1000)));
        return res.status(429).json({ error: "Limite de requisições desta chave atingido." });
      }
      next();
    };
  }

  function requireScope(scope) {
    return async (req, res, next) => {
      try {
        await schemaReady;
        const raw = String(req.get("x-api-key") || "").trim();
        if (raw.length < 24) return res.status(401).json({ error: "Envie a chave no header x-api-key." });
        const found = await databasePool.query(
          "SELECT id, label, scopes FROM studio_api_keys WHERE key_hash = $1 AND revoked_at IS NULL",
          [hashKey(raw)]
        );
        const key = found.rows[0];
        if (!key) return res.status(401).json({ error: "Chave de API não reconhecida ou revogada." });
        const scopes = Array.isArray(key.scopes) ? key.scopes : [];
        if (!scopes.includes(scope)) return res.status(403).json({ error: "A chave não possui o escopo " + scope + "." });
        req.apiKey = key;
        databasePool.query("UPDATE studio_api_keys SET last_used_at = NOW() WHERE id = $1", [key.id]).catch(() => {});
        return next();
      } catch (_error) {
        return res.status(503).json({ error: "Não foi possível validar a chave agora." });
      }
    };
  }

  async function resolveMember(userId) {
    const id = String(userId || "");
    if (!/^\d{1,20}$/.test(id)) return { error: "ID Roblox inválido." };
    const response = await fetch("https://users.roblox.com/v1/users/" + encodeURIComponent(id), { signal: AbortSignal.timeout(10000) });
    if (!response.ok) return { error: "Usuário não encontrado no Roblox." };
    const profile = await response.json();
    const membership = await getGroupMembership(id, profile.name);
    if (!membership.isGroupMember) return { error: "O jogador não faz parte do grupo." };
    return { id, profile, membership };
  }

  function actorLabel(req) {
    const raw = String((req.body && req.body.actor) || "").trim();
    return (raw || "Jogo · " + req.apiKey.label).slice(0, 100);
  }

  async function recordAction(req, userId, actionType, details, actor) {
    await databasePool.query(
      `INSERT INTO roblox_site_actions (target_user_id, action_type, actor_user_id, actor_username, details, matched_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
      [String(userId), actionType, ("api:" + req.apiKey.id).slice(0, 32), actor, JSON.stringify(details || {})]
    ).catch(() => {});
  }

  router.get("/health", (_req, res) => res.json({ ok: true, service: "eb-portal-api", time: new Date().toISOString() }));

  router.get("/member/:userId", requireScope("member:read"), rateLimit(120, 60000), async (req, res) => {
    try {
      const member = await resolveMember(req.params.userId);
      if (member.error) return res.status(404).json({ error: member.error });
      const history = await databasePool.query(
        `SELECT action_type, details, created_at FROM roblox_site_actions
         WHERE target_user_id = $1 AND action
