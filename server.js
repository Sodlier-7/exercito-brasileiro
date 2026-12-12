const express = require('express');
const path = require('path');
const axios = require('axios');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

const CLIENT_ID = process.env.ROBLOX_CLIENT_ID;
const CLIENT_SECRET = process.env.ROBLOX_CLIENT_SECRET;
const REDIRECT_URI = 'https://ebdobiel.onrender.com/auth/roblox/callback';

app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'chave-super-secreta-troque-isso',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

app.get('/auth/roblox', (req, res) => {
    const authUrl = `https://apis.roblox.com/oauth/v1/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=openid%20profile&response_type=code&prompt=select_account%20consent`;
    res.redirect(authUrl);
});

app.get('/auth/roblox/callback', async (req, res) => {
    const { code } = req.query;
    
    if (!code) {
        return res.redirect('/?erro=acesso_negado');
    }

    try {
        const tokenResponse = await axios.post('https://apis.roblox.com/oauth/v1/token', new URLSearchParams({
            client_id: CLIENT_ID,
            client_secret: CLIENT_SECRET,
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: REDIRECT_URI
        }).toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        const accessToken = tokenResponse.data.access_token;

        const userResponse = await axios.get('https://apis.roblox.com/oauth/v1/userinfo', {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        req.session.user = {
            id: userResponse.data.sub,
            name: userResponse.data.preferred_username,
            nickname: userResponse.data.nickname,
            picture: userResponse.data.picture
        };

        res.redirect('/dashboard');
    } catch (error) {
        console.error('Erro no OAuth:', error.response ? error.response.data : error.message);
        res.redirect('/?erro=falha_login');
    }
});

app.get('/auth/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.get('/api/me', (req, res) => {
    if (req.session && req.session.user) {
        res.json(req.session.user);
    } else {
        res.status(401).json({ error: 'Não autenticado' });
    }
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/privacidade', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'privacidade.html'));
});

app.get('/termos', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'termos.html'));
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
