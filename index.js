require("dotenv").config();

const express = require("express");
const { Client, Events, GatewayIntentBits } = require("discord.js");

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (_req, res) => {
  res.send(`
    <!doctype html>
    <html lang="pt-br">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Exército Brasileiro</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            min-height: 100vh;
            color: #eef5f0;
            background:
              radial-gradient(ellipse at center, #183328 0%, #101a16 48%, #0b100e 100%);
            font-family: Arial, Helvetica, sans-serif;
          }

          header {
            min-height: 76px;
            padding: 0 7%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid #ffffff18;
            background: #0b100ecc;
          }

          .brand {
            color: #f3f7f4;
            font-size: 19px;
            font-weight: 800;
            letter-spacing: 1px;
          }

          .brand span {
            display: block;
            margin-top: 4px;
            color: #a4b3aa;
            font-size: 10px;
            letter-spacing: 2px;
          }

          nav a {
            margin-left: 28px;
            color: #b7c5bc;
            font-size: 12px;
            font-weight: bold;
            letter-spacing: 1px;
            text-decoration: none;
          }

          nav a:hover {
            color: #42f59b;
          }

          main {
            min-height: calc(100vh - 76px);
            padding: 32px 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
          }

          .menu {
            width: min(100%, 720px);
          }

          .eyebrow {
            margin-bottom: 16px;
            color: #42f59b;
            font-size: 12px;
            font-weight: bold;
            letter-spacing: 4px;
          }

          h1 {
            margin: 0;
            font-size: clamp(38px, 8vw, 76px);
            line-height: 1;
            letter-spacing: 2px;
          }

          .subtitle {
            margin: 22px auto 34px;
            color: #b7c5bc;
            font-size: 17px;
            line-height: 1.6;
          }

          .buttons {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 16px;
          }

          .button {
            min-width: 220px;
            padding: 17px 24px;
            border: 1px solid #42f59b;
            border-radius: 9px;
            color: #07140d;
            background: linear-gradient(180deg, #49f5a0, #17bd69);
            box-shadow: 0 8px 24px #18d87535;
            font-size: 16px;
            font-weight: 800;
            cursor: pointer;
          }

          .button.secondary {
            color: #eaf5ee;
            background: #ffffff0a;
            box-shadow: none;
          }

          .button:hover {
            transform: translateY(-2px);
            filter: brightness(1.08);
          }

          #status {
            min-height: 22px;
            margin-top: 22px;
            color: #a9b8af;
            font-size: 14px;
          }

          footer {
            padding: 16px;
            color: #77877d;
            font-size: 11px;
            text-align: center;
          }

          @media (max-width: 600px) {
            header {
              padding: 16px 5%;
              align-items: flex-start;
              gap: 14px;
              flex-direction: column;
            }

            nav a {
              margin: 0 16px 0 0;
            }

            .button {
              width: min(100%, 320px);
            }
          }
        </style>
      </head>

      <body>
        <header>
          <div class="brand">
            EB | EXÉRCITO BRASILEIRO
            <span>COMUNIDADE NO ROBLOX</span>
          </div>

          <nav>
            <a href="/">INÍCIO</a>
            <a href="#acesso">ACESSO</a>
          </nav>
        </header>

        <main>
          <section class="menu" id="acesso">
            <div class="eyebrow">PORTAL OFICIAL</div>
            <h1>EXÉRCITO<br>BRASILEIRO</h1>
            <p class="subtitle">
              Acesse o portal da comunidade e acompanhe as atividades do grupo.
            </p>

            <div class="buttons">
              <button class="button" type="button" onclick="mostrarAviso()">
                Entrar com Roblox
              </button>

              <button class="button secondary" type="button" onclick="mostrarAviso()">
                Acessar Discord
              </button>
            </div>

            <p id="status" aria-live="polite"></p>
          </section>
        </main>

        <footer>Portal da comunidade · Site em desenvolvimento</footer>

        <script>
          function mostrarAviso() {
            document.getElementById("status").textContent =
              "A conexão de login ainda será configurada.";
          }
        </script>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`Site disponível em http://localhost:${PORT}`);
});

if (process.env.DISCORD_TOKEN) {
  const bot = new Client({
    intents: [GatewayIntentBits.Guilds],
  });

  bot.once(Events.ClientReady, (client) => {
    console.log(`Bot conectado como ${client.user.tag}`);
  });

  bot.login(process.env.DISCORD_TOKEN).catch((error) => {
    console.error("Não foi possível conectar o bot. Confira o token no .env.");
    console.error(error.message);
  });
} else {
  console.log("DISCORD_TOKEN não configurado; o site iniciará sem o bot.");
}