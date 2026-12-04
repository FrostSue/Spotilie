const express = require('express');
const { getAuthUrl, exchangeCode } = require('../spotify');

const router = express.Router();

router.get('/login', (req, res) => {
  res.redirect(getAuthUrl());
});

router.get('/callback', async (req, res) => {
  const { code, error } = req.query;
  if (error) return res.status(400).send(`Auth error: ${error}`);
  if (!code) return res.status(400).send('No code received');
  try {
    await exchangeCode(code);
    res.send('<h2>Authenticated! Spotilie is now tracking your plays.</h2><p>You can close this tab.</p>');
  } catch (err) {
    res.status(500).send(`Token exchange failed: ${err.message}`);
  }
});

module.exports = router;
