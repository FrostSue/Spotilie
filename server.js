require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRouter = require('./src/routes/auth');
const nowPlayingRouter = require('./src/routes/now-playing');
const historyRouter = require('./src/routes/history');
const statsRouter = require('./src/routes/stats');
const widgetRouter = require('./src/routes/widget');
const badgeRouter = require('./src/routes/badge');
const embedRouter = require('./src/routes/embed');

const { initDatabase } = require('./src/database');
const { startTracker } = require('./src/tracker');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/auth', authRouter);
app.use('/api/now-playing', nowPlayingRouter);
app.use('/api/recently-played', historyRouter);
app.use('/api/stats', statsRouter);
app.use('/widget', widgetRouter);
app.use('/badge', badgeRouter);
app.use('/embed', embedRouter);

async function main() {
  initDatabase();
  startTracker();
  app.listen(PORT, () => {
    console.log(`Spotilie running on http://localhost:${PORT}`);
    console.log(`Auth: http://localhost:${PORT}/auth/login`);
  });
}

main();
