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
        user.rank = 'Não está no grupo';
        user.rankId = 0;
        
        try {
            const thumbRes = await axios.get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${user.id}&size=420x420&format=Png&isCircular=true`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
            if (thumbRes.data && thumbRes.data.data && thumbRes.data.data.length > 0) {
                user.avatarUrl = thumbRes.data.data[0].imageUrl;
            }
        } catch (err) { console.log('Erro avatar:', err.message); }

        try {
            const cloudRes = await axios.get(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${user.id}`, { headers: { 'x-api-key': ROBLOX_API_KEY } });
            if (cloudRes.data && cloudRes.data.role) {
                const roleId = cloudRes.data.role.split('/').pop(); 
                const rolesRes = await axios.get(`https://groups.roblox.com/v1/groups/${GROUP_ID}/roles`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
                const roleInfo = rolesRes.data.roles.find(r => r.id.toString() === roleId);
                if (roleInfo) {
                    user.rank = roleInfo.name;
                    user.rankId = roleInfo.rank;
                }
            }
        } catch (err) {
            try {
                const groupRes = await axios.get(`https://groups.roblox.com/v1/users/${user.id}/groups/roles`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
                const groupInfo = groupRes.data.data.find(g => g.group.id.toString() === GROUP_ID);
                if (groupInfo) {
                    user.rank = groupInfo.role.name;
                    user.rankId = groupInfo.role.rank;
                }
            } catch (err2) { user.rank = 'Erro no Roblox'; }
        }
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
    } else { res.status(404).json({ error: 'Treino não encontrado' }); }
});

app.get('/api/roblox/cargos', async (req, res) => {
    try {
        const response = await axios.get(`https://groups.roblox.com/v1/groups/${GROUP_ID}/roles`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        res.json(response.data.roles);
    } catch (error) { res.status(500).json({ error: 'Erro ao buscar cargos.' }); }
});

app.post('/api/roblox/entregar-patente', async (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const { robloxIdAlvo, roleId } = req.body;
    try {
        await axios.patch(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxIdAlvo}`, { role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
        res.json({ success: true, message: 'Patente entregue com sucesso!' });
    } catch (error) { res.status(500).json({ error: 'Falha ao entregar.' }); }
});

app.post('/api/roblox/aceitar-membro', async (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    const { robloxId, roleId } = req.body;
    try {
        await axios.post(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships`, { user: `users/${robloxId}`, role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
        res.json({ success: true, message: 'Membro aceito!' });
    } catch (error) {
        try {
            await axios.patch(`https://apis.roblox.com/cloud/v2/groups/${GROUP_ID}/memberships/${robloxId}`, { role: `groups/${GROUP_ID}/roles/${roleId}` }, { headers: { 'x-api-key': ROBLOX_API_KEY, 'Content-Type': 'application/json' } });
            res.json({ success: true, message: 'Cargo atualizado!' });
        } catch (err2) { res.status(500).json({ error: 'Erro ao adicionar membro.' }); }
    }
});

// ROTAS DAS PÁGINAS HTML
const sendPage = (page) => (req, res) => {
    if (!req.session || !req.session.user) return res.redirect('/');
    res.sendFile(path.join(__dirname, 'public', page));
};

app.get('/inicio', sendPage('dashboard.html'));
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

app.listen(PORT, () => { console.log(`Servidor rodando na porta ${PORT}`); });
