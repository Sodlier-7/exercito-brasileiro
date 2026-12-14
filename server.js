const express = require('express');
const path = require('path');
const axios = require('axios');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

const CLIENT_ID = process.env.ROBLOX_CLIENT_ID;
const CLIENT_SECRET = process.env.ROBLOX_CLIENT_SECRET;
const REDIRECT_URI = 'https://ebdobiel.onrender.com/auth/roblox/callback';
const GROUP_ID = '149780285';
const IS_MAINTENANCE = process.env.MANUTENCAO === 'true';
const ROBLOX_API_KEY = process.env.ROBLOX_API_KEY;
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://luis12e3672_db_user:0pVm5oUDTPdEeGYG@ebdobiel.ghuwtcm.mongodb.net/ebdobiel?retryWrites=true&w=majority';

const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const DISCORD_GUILD_ID = process.env.DISCORD_GUILD_ID;
const DISCORD_LOG_CHANNEL_ID = process.env.DISCORD_LOG_CHANNEL_ID;
const DISCORD_CIVIL_ROLE_ID = process.env.DISCORD_CIVIL_ROLE_ID;
const ADMIN_RANK_MIN = parseInt(process.env.ADMIN_RANK_MIN || '100');

let treinosDB = [];
let cargosCache = { data: null, timestamp: 0 };
let userRankCache = {};
let syncCodes = {};
const CACHE_TTL = 10 * 60 * 1000;
let discordClient = null;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET || 'chave-super-secreta-troque-isso',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGO_URI, ttl: 24 * 60 * 60 }),
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    if (IS_MAINTENANCE && req.path !== '/manutencao' && !req.path.startsWith('/logo.png')) {
        return res.redirect('/manutencao');
    }
    if (!IS_MAINTENANCE && req.path === '/manutencao') {
        return res.redirect('/');
    }
    next();
});

app.use(express.static(path.join(__dirname, 'public')));

async function getGroupRoles() {
    const now = Date.now();
    if (cargosCache.data && (now - cargosCache.timestamp) < CACHE_TTL) return cargosCache.data;

    try {
        const response = await axios.get(`https://groups.roblox.com/v1/groups/${GROUP_ID}/roles`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'application/json' },
            timeout: 8000
        });
        if (response.data && response.data.roles) {
            cargosCache = { data: response.data.roles, timestamp: now };
            return response.data.roles;
        }
    } catch (err) {
        if (ROBLOX_API_KEY) {
            try {
                const cloudRes = await axios.get(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/roles`, {
                    headers: { 'x-api-key': ROBLOX_API_KEY },
                    timeout: 8000
                });
                const roles = (cloudRes.data.groupRoles || cloudRes.data.roles || []).map(r => ({
                    id: parseInt(r.id || r.path.split('/').pop()),
                    name: r.displayName || r.name,
                    rank: r.rank,
                    memberCount: r.memberCount || 0
                }));
                if (roles.length > 0) {
                    cargosCache = { data: roles, timestamp: now };
                    return roles;
                }
            } catch (cloudErr) {}
        }
        if (cargosCache.data) return cargosCache.data;
        throw err;
    }
}

async function getUserRank(userId) {
    const now = Date.now();
    if (userRankCache[userId] && (now - userRankCache[userId].timestamp) < CACHE_TTL) return userRankCache[userId];

    try {
        const membersRes = await axios.get(`https://groups.roblox.com/v1/groups/${GROUP_ID}/users?limit=100&sortOrder=Asc`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'application/json' },
            timeout: 8000
        });
        const members = membersRes.data.data || [];
        const found = members.find(m => m.user.userId.toString() === userId.toString());
        if (found && found.role) {
            const result = { rank: found.role.name, rankId: found.role.rank, timestamp: now };
            userRankCache[userId] = result;
            return result;
        }
    } catch (err) {}

    if (ROBLOX_API_KEY) {
        try {
            const cloudRes = await axios.get(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${userId}`, {
                headers: { 'x-api-key': ROBLOX_API_KEY },
                timeout: 8000
            });
            if (cloudRes.data && cloudRes.data.role) {
                const roleId = cloudRes.data.role.split('/').pop();
                const roles = await getGroupRoles();
                const roleInfo = roles.find(r => r.id.toString() === roleId);
                if (roleInfo) {
                    const result = { rank: roleInfo.name, rankId: roleInfo.rank, timestamp: now };
                    userRankCache[userId] = result;
                    return result;
                }
            }
        } catch (err) {}
    }

    try {
        const groupRes = await axios.get(`https://groups.roblox.com/v1/users/${userId}/groups/roles`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'application/json' },
            timeout: 8000
        });
        const groupInfo = groupRes.data.data.find(g => g.group.id.toString() === GROUP_ID);
        if (groupInfo) {
            const result = { rank: groupInfo.role.name, rankId: groupInfo.role.rank, timestamp: now };
            userRankCache[userId] = result;
            return result;
        }
        return { rank: 'Não está no grupo', rankId: 0, timestamp: now };
    } catch (err) {
        if (userRankCache[userId]) return userRankCache[userId];
        return { rank: 'Sem patente', rankId: 0, timestamp: now };
    }
}

async function logDiscord(mensagem) {
    if (!discordClient || !DISCORD_LOG_CHANNEL_ID) return;
    try {
        const canal = await discordClient.channels.fetch(DISCORD_LOG_CHANNEL_ID);
        if (canal) canal.send(mensagem);
    } catch (err) {}
}

async function rebaixarNoRoblox(robloxId, roleId) {
    await axios.patch(
        `https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxId}`,
        { role: `groups/${GROUP_ID}/roles/${roleId}` },
        { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } }
    );
    delete userRankCache[robloxId];
}

async function rebaixarNoDiscord(discordId) {
    if (!discordClient) throw new Error('Bot offline');
    const guild = await discordClient.guilds.fetch(DISCORD_GUILD_ID);
    const member = await guild.members.fetch(discordId);
    const cargosMilitares = member.roles.cache.filter(r => {
        const name = r.name.toUpperCase();
        return name.includes('[') && (name.includes('PR]') || name.includes('GD]') || name.includes('OF-') || name.includes('ADM') || name.includes('GEN') || name.includes('GOV') || name.includes('AL-ES'));
    });
    for (const [id] of cargosMilitares) {
        await member.roles.remove(id).catch(() => {});
    }
    if (DISCORD_CIVIL_ROLE_ID) {
        await member.roles.add(DISCORD_CIVIL_ROLE_ID).catch(() => {});
    }
    await member.setNickname(member.user.username).catch(() => {});
}

async function banirNoDiscord(discordId, motivo, dias) {
    if (!discordClient) throw new Error('Bot offline');
    const guild = await discordClient.guilds.fetch(DISCORD_GUILD_ID);
    await guild.members.ban(discordId, { reason: motivo || 'Regulamento Disciplinar' });
    if (dias && dias > 0) {
        setTimeout(async () => {
            try {
                await guild.members.unban(discordId, 'Cumprimento de banimento temporário');
            } catch (err) {}
        }, dias * 24 * 60 * 60 * 1000);
    }
}

app.get('/auth/roblox', (req, res) => {
    req.session.oauthState = Math.random().toString(36).substring(2, 15);
    const authUrl = `https://apis.roblox.com/oauth/v1/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=openid%20profile&response_type=code&state=${req.session.oauthState}&prompt=select_account%20consent`;
    res.redirect(authUrl);
});

app.get('/auth/roblox/callback', async (req, res) => {
    const { code, state } = req.query;
    if (!code || state !== req.session.oauthState) return res.redirect('/?erro=acesso_negado');

    try {
        const tokenResponse = await axios.post('https://apis.roblox.com/oauth/v1/token', new URLSearchParams({
            client_id: CLIENT_ID,
            client_secret: CLIENT_SECRET,
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: REDIRECT_URI
        }).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });

        const accessToken = tokenResponse.data.access_token;
        const userResponse = await axios.get('https://apis.roblox.com/oauth/v1/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` }
        });

        req.session.user = {
            id: userResponse.data.sub,
            name: userResponse.data.preferred_username,
            nickname: userResponse.data.nickname,
            picture: userResponse.data.picture
        };

        res.redirect('/inicio');
    } catch (error) {
        res.redirect('/?erro=falha_login');
    }
});

app.get('/auth/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.get('/api/me', async (req, res) => {
    if (req.session && req.session.user) {
        const user = { ...req.session.user };
        user.avatarUrl = null;
        
        try {
            const thumbRes = await axios.get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${user.id}&size=420x420&format=Png&isCircular=true`, {
                headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 8000
            });
            if (thumbRes.data && thumbRes.data.data && thumbRes.data.data.length > 0) {
                user.avatarUrl = thumbRes.data.data[0].imageUrl;
            }
        } catch (err) {}

        const rankData = await getUserRank(user.id);
        user.rank = rankData.rank;
        user.rankId = rankData.rankId;
        user.isAdmin = rankData.rankId >= ADMIN_RANK_MIN;

        res.json(user);
    } else {
        res.status(401).json({ error: 'Não autenticado' });
    }
});

app.post('/api/sync/gerar', async (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const rankData = await getUserRank(req.session.user.id);
    let prefix = '[EB]';
    if (rankData && rankData.rank) {
        const match = rankData.rank.match(/\[.*?\]/);
        if (match) prefix = match[0];
        else if (rankData.rank !== 'Sem patente' && rankData.rank !== 'Não está no grupo') prefix = `[${rankData.rank}]`;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    syncCodes[code] = { robloxName: req.session.user.name, rankPrefix: prefix, timestamp: Date.now() };
    res.json({ code });
});

app.get('/api/sync/validar', (req, res) => {
    const { code } = req.query;
    const data = syncCodes[code];
    if (!data) return res.status(404).json({ error: 'Código inválido' });
    if (Date.now() - data.timestamp > 10 * 60 * 1000) {
        delete syncCodes[code];
        return res.status(404).json({ error: 'Código expirado' });
    }
    delete syncCodes[code];
    res.json({ robloxName: data.robloxName, rankPrefix: data.rankPrefix });
});

async function checarAdmin(req, res, next) {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const rankData = await getUserRank(req.session.user.id);
    if (rankData.rankId < ADMIN_RANK_MIN) return res.status(403).json({ error: 'Sem permissão.' });
    next();
}

app.post('/api/admin/rebaixar', checarAdmin, async (req, res) => {
    const { robloxId, discordId, roleId, motivo, regra } = req.body;
    if (!robloxId || !roleId) return res.status(400).json({ error: 'Informe o ID do Roblox e a nova patente.' });
    try {
        await rebaixarNoRoblox(robloxId, roleId);
        if (discordId) await rebaixarNoDiscord(discordId);
        await logDiscord(`⬇️ **${req.session.user.name}** aplicou Rebaixamento (${regra || 'Manual'}) em ${robloxId}${discordId ? ` / <@${discordId}>` : ''}. Motivo: ${motivo || 'Não informado'}`);
        res.json({ success: true, message: 'Rebaixamento aplicado com sucesso.' });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao rebaixar: ' + (err.message || 'verifique os IDs.') });
    }
});

app.post('/api/admin/exilio', checarAdmin, async (req, res) => {
    const { robloxId, discordId, motivo, regra } = req.body;
    if (!robloxId) return res.status(400).json({ error: 'Informe o ID do Roblox.' });
    try {
        const roles = await getGroupRoles();
        const civil = roles.find(r => r.rank === 1);
        if (!civil) return res.status(500).json({ error: 'Cargo de Entrada/Membro (rank 1) não encontrado.' });
        await rebaixarNoRoblox(robloxId, civil.id);
        if (discordId) await rebaixarNoDiscord(discordId);
        await logDiscord(`⚖️ **${req.session.user.name}** aplicou Exílio (${regra || 'Manual'}) em ${robloxId}${discordId ? ` / <@${discordId}>` : ''}. Motivo: ${motivo || 'Não informado'}`);
        res.json({ success: true, message: 'Exílio aplicado: militar movido para civil.' });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao aplicar exílio: ' + (err.message || 'verifique os IDs.') });
    }
});

app.post('/api/admin/exilio-permanente', checarAdmin, async (req, res) => {
    const { robloxId, discordId, motivo, regra } = req.body;
    if (!robloxId || !discordId) return res.status(400).json({ error: 'Informe ID do Roblox e ID do Discord.' });
    try {
        await axios.delete(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxId}`, {
            headers: { 'x-api-key': ROBLOX_API_KEY }
        });
        delete userRankCache[robloxId];
        await banirNoDiscord(discordId, `Exílio Permanente (${regra || 'Manual'}): ${motivo || ''}`, 0);
        await logDiscord(`⛔ **${req.session.user.name}** aplicou Exílio Permanente (${regra || 'Manual'}) em ${robloxId} / <@${discordId}>. Motivo: ${motivo || 'Não informado'}`);
        res.json({ success: true, message: 'Exílio Permanente aplicado (expulso do grupo Roblox e banido do Discord).' });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao aplicar exílio permanente: ' + (err.message || 'verifique os IDs.') });
    }
});

app.post('/api/admin/banir', checarAdmin, async (req, res) => {
    const { discordId, robloxId, motivo, dias, regra } = req.body;
    if (!discordId && !robloxId) return res.status(400).json({ error: 'Informe ao menos o ID do Discord ou do Roblox.' });
    try {
        if (discordId) {
            await banirNoDiscord(discordId, `Banimento (${regra || 'Manual'}): ${motivo || ''}`, parseInt(dias || 0));
        }
        if (robloxId) {
            try {
                await axios.delete(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxId}`, {
                    headers: { 'x-api-key': ROBLOX_API_KEY }
                });
                delete userRankCache[robloxId];
            } catch (rbErr) {}
        }
        await logDiscord(`🔨 **${req.session.user.name}** aplicou Banimento (${regra || 'Manual'}) ${dias ? `por ${dias} dias` : 'permanente'} em ${discordId ? `<@${discordId}>` : ''}${robloxId ? ` / Roblox: ${robloxId}` : ''}. Motivo: ${motivo || 'Não informado'}`);
        res.json({ success: true, message: 'Banimento aplicado com sucesso.' });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao banir: ' + (err.message || 'verifique os IDs e permissões do bot.') });
    }
});

app.get('/api/treinos', (req, res) => res.json(treinosDB));

app.post('/api/treinos', (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const { serverCode, category, time, instructions } = req.body;
    const novoTreino = { id: Date.now(), serverCode, category, time, instructions, criadoPor: req.session.user.name, confirmados: [] };
    treinosDB.push(novoTreino);
    res.json({ success: true, treino: novoTreino });
});

app.post('/api/treinos/:id/confirmar', (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const treino = treinosDB.find(t => t.id == req.params.id);
    if (treino) {
        if (!treino.confirmados.includes(req.session.user.name)) treino.confirmados.push(req.session.user.name);
        res.json({ success: true });
    } else { res.status(404).json({ error: 'Treino não encontrado' }); }
});

app.get('/api/roblox/cargos', async (req, res) => {
    try {
        const roles = await getGroupRoles();
        res.json(roles);
    } catch (error) { res.status(500).json({ error: 'Erro ao buscar cargos.' }); }
});

app.post('/api/roblox/entregar-patente', async (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const { robloxIdAlvo, roleId } = req.body;
    try {
        await axios.patch(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxIdAlvo}`, { role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
        delete userRankCache[robloxIdAlvo];
        res.json({ success: true, message: 'Patente entregue com sucesso!' });
    } catch (error) { res.status(500).json({ error: 'Falha ao entregar.' }); }
});

app.post('/api/roblox/aceitar-membro', async (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const { robloxId, roleId } = req.body;
    try {
        await axios.post(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships`, { user: `users/${robloxId}`, role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
        delete userRankCache[robloxId];
        res.json({ success: true, message: 'Membro aceito!' });
    } catch (error) {
        try {
            await axios.patch(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxId}`, { role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
            delete userRankCache[robloxId];
            res.json({ success: true, message: 'Cargo atualizado!' });
        } catch (err2) { res.status(500).json({ error: 'Erro ao adicionar membro.' }); }
    }
});

const sendPage = (page) => (req, res) => {
    if (!req.session || !req.session.user) return res.redirect('/');
    res.sendFile(path.join(__dirname, 'public', page));
};

app.get('/inicio', sendPage('inicio.html'));
app.get('/sincronizar', sendPage('sincronizar.html'));
app.get('/regras', sendPage('regras.html'));
app.get('/alistamento', sendPage('alistamento.html'));
app.get('/entregar', sendPage('entregar.html'));
app.get('/treino', sendPage('treino.html'));
app.get('/hierarquia', sendPage('hierarquia.html'));
app.get('/discord', sendPage('discord.html'));
app.get('/rebaixamentos', sendPage('rebaixamentos.html'));
app.get('/exilio', sendPage('exilio.html'));
app.get('/exilio-permanente', sendPage('exilio-permanente.html'));
app.get('/banimento', sendPage('banimento.html'));

app.get('/manutencao', (req, res) => res.sendFile(path.join(__dirname, 'public', 'manutencao.html')));
app.get('/privacidade', (req, res) => res.sendFile(path.join(__dirname, 'public', 'privacidade.html')));
app.get('/termos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'termos.html')));

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    if (DISCORD_BOT_TOKEN && DISCORD_CLIENT_ID && DISCORD_GUILD_ID) {
        iniciarBot();
    }
});

async function iniciarBot() {
    discordClient = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

    discordClient.once('ready', async () => {
        console.log(`Bot online como ${discordClient.user.tag}`);
        try {
            const commands = [
                new SlashCommandBuilder()
                    .setName('sincronizar')
                    .setDescription('Sincroniza seu apelido com a patente do Roblox')
                    .addStringOption(opt => opt.setName('codigo').setDescription('Código gerado no site').setRequired(true)),
                new SlashCommandBuilder()
                    .setName('banir')
                    .setDescription('Bane um usuário do servidor Discord')
                    .addUserOption(opt => opt.setName('usuario').setDescription('Usuário a banir').setRequired(true))
                    .addIntegerOption(opt => opt.setName('dias').setDescription('Dias de ban (0 = permanente)').setRequired(false))
                    .addStringOption(opt => opt.setName('motivo').setDescription('Motivo / Regra').setRequired(false))
                    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
                new SlashCommandBuilder()
                    .setName('rebaixar')
                    .setDescription('Rebaixa um usuário no Roblox e Discord')
                    .addStringOption(opt => opt.setName('roblox_id').setDescription('ID do Roblox').setRequired(true))
                    .addUserOption(opt => opt.setName('discord').setDescription('Usuário do Discord').setRequired(false))
                    .addStringOption(opt => opt.setName('motivo').setDescription('Motivo / Regra').setRequired(false))
                    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
            ];
            const rest = new REST({ version: '10' }).setToken(DISCORD_BOT_TOKEN);
            await rest.put(Routes.applicationGuildCommands(DISCORD_CLIENT_ID, DISCORD_GUILD_ID), { body: commands });
            console.log('Comandos registrados');
        } catch (err) {
            console.error('Erro ao registrar comandos:', err);
        }
    });

    discordClient.on('interactionCreate', async interaction => {
        if (!interaction.isChatInputCommand()) return;

        if (interaction.commandName === 'sincronizar') {
            const code = interaction.options.getString('codigo');
            await interaction.deferReply({ ephemeral: true });
            try {
                const res = await axios.get(`http://localhost:${PORT}/api/sync/validar?code=${code}`);
                const { robloxName, rankPrefix } = res.data;
                const nick = `${rankPrefix} ${robloxName}`.substring(0, 32);
                await interaction.member.setNickname(nick);
                await interaction.editReply(`Apelido atualizado para: ${nick}`);
            } catch (err) {
                await interaction.editReply('Código inválido ou expirado. Gere um novo no site.');
            }
        }

        if (interaction.commandName === 'banir') {
            const alvo = interaction.options.getUser('usuario');
            const dias = interaction.options.getInteger('dias') || 0;
            const motivo = interaction.options.getString('motivo') || 'Regulamento Disciplinar';
            await interaction.deferReply({ ephemeral: true });
            try {
                await banirNoDiscord(alvo.id, motivo, dias);
                await logDiscord(`🔨 **${interaction.user.tag}** baniu <@${alvo.id}> (${dias ? `${dias} dias` : 'permanente'}). Motivo: ${motivo}`);
                await interaction.editReply(`Usuário ${alvo.tag} banido.`);
            } catch (err) {
                await interaction.editReply('Erro ao banir: ' + err.message);
            }
        }

        if (interaction.commandName === 'rebaixar') {
            const robloxId = interaction.options.getString('roblox_id');
            const discordUser = interaction.options.getUser('discord');
            const motivo = interaction.options.getString('motivo') || 'Regulamento Disciplinar';
            await interaction.deferReply({ ephemeral: true });
            try {
                const roles = await getGroupRoles();
                const userRank = await getUserRank(robloxId);
                const below = roles.filter(r => r.rank < userRank.rankId && r.rank >= 2).sort((a, b) => b.rank - a.rank);
                const target = below[0] || roles.find(r => r.rank === 1);
                if (!target) return interaction.editReply('Não foi possível determinar o próximo cargo.');
                await rebaixarNoRoblox(robloxId, target.id);
                if (discordUser) await rebaixarNoDiscord(discordUser.id);
                await logDiscord(`⬇️ **${interaction.user.tag}** rebaixou ${robloxId} para ${target.name}. Motivo: ${motivo}`);
                await interaction.editReply(`Rebaixado para ${target.name}.`);
            } catch (err) {
                await interaction.editReply('Erro ao rebaixar: ' + err.message);
            }
        }
    });

    discordClient.login(DISCORD_BOT_TOKEN).catch(err => console.error('Erro ao logar bot:', err));
}
