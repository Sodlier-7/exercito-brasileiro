const express = require('express');
const path = require('path');
const axios = require('axios');
const session = require('express-session');
const MongoStore = require('connect-mongo');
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

let treinosDB = [];
let cargosCache = { data: null, timestamp: 0 };
let userRankCache = {};
const CACHE_TTL = 10 * 60 * 1000;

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
    if (cargosCache.data && (now - cargosCache.timestamp) < CACHE_TTL) {
        return cargosCache.data;
    }

    try {
        const response = await axios.get(`https://groups.roblox.com/v1/groups/${GROUP_ID}/roles`, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json'
            },
            timeout: 8000
        });
        if (response.data && response.data.roles) {
            cargosCache = { data: response.data.roles, timestamp: now };
            return response.data.roles;
        }
    } catch (err) {
        console.log('Erro getGroupRoles público:', err.message);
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
            } catch (cloudErr) {
                console.log('Erro getGroupRoles cloud:', cloudErr.message);
            }
        }
        if (cargosCache.data) return cargosCache.data;
        throw err;
    }
}

async function getUserRank(userId) {
    const now = Date.now();
    if (userRankCache[userId] && (now - userRankCache[userId].timestamp) < CACHE_TTL) {
        return userRankCache[userId];
    }

    // 1. Tenta pela lista de membros do grupo (funciona de onde /roles funciona)
    try {
        const membersRes = await axios.get(`https://groups.roblox.com/v1/groups/${GROUP_ID}/users?limit=100&sortOrder=Asc`, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json'
            },
            timeout: 8000
        });
        const members = membersRes.data.data || [];
        const found = members.find(m => m.user.userId.toString() === userId.toString());
        if (found && found.role) {
            const result = { rank: found.role.name, rankId: found.role.rank, timestamp: now };
            userRankCache[userId] = result;
            return result;
        }
    } catch (err) {
        console.log('Erro membros do grupo:', err.message);
    }

    // 2. Tenta Cloud API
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
        } catch (err) {
            console.log('Erro Cloud API membership:', err.response ? JSON.stringify(err.response.data) : err.message);
        }
    }

    // 3. Fallback API pública de usuário
    try {
        const groupRes = await axios.get(`https://groups.roblox.com/v1/users/${userId}/groups/roles`, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json'
            },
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
        console.log('Erro API pública usuário:', err.message);
        if (userRankCache[userId]) return userRankCache[userId];
        return { rank: 'Sem patente', rankId: 0, timestamp: now };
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
                headers: { 'User-Agent': 'Mozilla/5.0' },
                timeout: 8000
            });
            if (thumbRes.data && thumbRes.data.data && thumbRes.data.data.length > 0) {
                user.avatarUrl = thumbRes.data.data[0].imageUrl;
            }
        } catch (err) {}

        const rankData = await getUserRank(user.id);
        user.rank = rankData.rank;
        user.rankId = rankData.rankId;

        res.json(user);
    } else {
        res.status(401).json({ error: 'Não autenticado' });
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
    } else {
        res.status(404).json({ error: 'Treino não encontrado' });
    }
});

app.get('/api/roblox/cargos', async (req, res) => {
    try {
        const roles = await getGroupRoles();
        res.json(roles);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar cargos.' });
    }
});

app.post('/api/roblox/entregar-patente', async (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const { robloxIdAlvo, roleId } = req.body;
    try {
        await axios.patch(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxIdAlvo}`, { role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
        delete userRankCache[robloxIdAlvo];
        res.json({ success: true, message: 'Patente entregue com sucesso!' });
    } catch (error) {
        res.status(500).json({ error: 'Falha ao entregar.' });
    }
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
        } catch (err2) {
            res.status(500).json({ error: 'Erro ao adicionar membro.' });
        }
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

app.get('/manutencao', (req, res) => res.sendFile(path.join(__dirname, 'public', 'manutencao.html')));
app.get('/privacidade', (req, res) => res.sendFile(path.join(__dirname, 'public', 'privacidade.html')));
app.get('/termos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'termos.html')));

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
