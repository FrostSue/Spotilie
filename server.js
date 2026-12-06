require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRouter = require('./src/routes/auth');
const nowPlayingRouter = require('./src/routes/now-playing');
const historyRouter = require('./src/routes/history');
const statsRouter = require('./src/routes/stats');
const embedRouter = require('./src/routes/embed');

const { initDatabase } = require('./src/database');
const { startTracker } = require('./src/tracker');
const { getCard } = require('./src/cardStore');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/auth', authRouter);
app.use('/api/now-playing', nowPlayingRouter);
app.use('/api/recently-played', historyRouter);
app.use('/api/stats', statsRouter);
app.use('/embed', embedRouter);

app.get('/card/:id', (req, res) => {
  const buf = getCard(req.params.id);
  if (!buf) return res.sendStatus(404);
  res.set('Content-Type', 'image/png');
  res.send(buf);
});

async function startBot(webhookDomain) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return;
  try {
    const { Bot, webhookCallback } = require('grammy');
    const botModule = require('./src/bot');
    const bot = botModule.createBot();

    if (webhookDomain) {
      const secret = process.env.TELEGRAM_BOT_TOKEN.replace(':', '_');
      const webhookPath = `/webhook/${secret}`;
      await bot.api.setWebhook(`${webhookDomain}${webhookPath}`);
      const handler = webhookCallback(bot, 'express');
      app.post(webhookPath, async (req, res, next) => {
        try { await handler(req, res); } catch (err) {
          console.error('[bot] Webhook handler error:', err.message);
          if (!res.headersSent) res.sendStatus(200);
        }
      });
      console.log(`[bot] Webhook set at ${webhookDomain}${webhookPath}`);
    } else {
      bot.start({ onStart: () => console.log('[bot] Polling started') });
    }
  } catch (err) {
    console.error('[bot] Failed to start:', err.message);
  }
}

async function main() {
  await initDatabase();
  await startTracker();

  const webhookDomain = process.env.WEBHOOK_DOMAIN || null;
  await startBot(webhookDomain);

  app.listen(PORT, () => {
    console.log(`Spotilie running on http://localhost:${PORT}`);
  });
}

main();
