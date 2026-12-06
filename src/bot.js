const axios = require('axios');
const { Bot, InlineKeyboard, InputFile } = require('grammy');
const { handleNow, fetchProfilePhoto } = require('./commands/now');
const { handleRecent } = require('./commands/recent');
const { handleStats } = require('./commands/stats');
const { generateNowPlayingCard } = require('./card');

const fileIdCache = new Map();

function createBot() {
  const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);
  const INTERNAL = `http://localhost:${process.env.PORT || 3000}`;
  const PUBLIC_URL = process.env.WEBHOOK_DOMAIN || process.env.SPOTILIE_API_URL || INTERNAL;

  async function isConnected(userId) {
    try {
      const res = await axios.get(`${INTERNAL}/auth/status`, { params: { user_id: userId } });
      return res.data.connected === true;
    } catch {
      return false;
    }
  }

  function connectKeyboard(userId) {
    return new InlineKeyboard().url('🔗  Connect Spotify', `${PUBLIC_URL}/auth/login?user_id=${userId}`);
  }

  bot.command('start', async (ctx) => {
    const userId = String(ctx.from.id);
    const name = ctx.from.first_name || 'there';
    const connected = await isConnected(userId);

    if (connected) {
      return ctx.reply(
        `Hi ${name},\n\n` +
        `Your Spotify is connected. 🎵\n\n` +
        `/now — now-playing card\n` +
        `/recent — last 5 tracks\n` +
        `/stats — weekly listening stats\n` +
        `/disconnect — unlink Spotify\n\n` +
        `Share inline by typing <b>@Spotilie_bot</b> in any chat.\n` +
        `Use /help to see all commands.`,
        { parse_mode: 'HTML' }
      );
    }

    return ctx.reply(
      `Hi ${name},\n\n` +
      `Follow these steps to start using Spotilie —\n\n` +
      `1. Use /connect to link your Spotify account.\n` +
      `2. Open the provided link and authorize Spotilie on Spotify.\n` +
      `3. Once you see a ✅ success message, come back here and use /now.\n\n` +
      `Share what you're listening to:\n` +
      `/now — now-playing card\n` +
      `/recent — last 5 tracks\n` +
      `/stats — weekly listening stats\n\n` +
      `Share inline by typing <b>@Spotilie_bot</b> in any chat.\n` +
      `Use /help to see all commands.`,
      { parse_mode: 'HTML' }
    );
  });

  bot.command('connect', async (ctx) => {
    const userId = String(ctx.from.id);
    const connected = await isConnected(userId);

    if (connected) {
      return ctx.reply(`✅ Your Spotify is already connected.\n\nUse /disconnect to unlink it.`);
    }

    return ctx.reply(
      `Link your Spotify account —\n\n` +
      `1. Tap the button below.\n` +
      `2. Authorize Spotilie on Spotify.\n` +
      `3. Come back here and use /now.`,
      { reply_markup: connectKeyboard(userId) }
    );
  });

  bot.command('help', async (ctx) => {
    return ctx.reply(
      `📖 <b>Spotilie Commands</b>\n\n` +
      `/now — now-playing card\n` +
      `/recent — last 5 tracks\n` +
      `/stats — weekly listening stats\n` +
      `/connect — link your Spotify\n` +
      `/disconnect — unlink your Spotify\n` +
      `/help — show this message\n\n` +
      `Share inline by typing <b>@Spotilie_bot</b> in any chat.`,
      { parse_mode: 'HTML' }
    );
  });

  bot.command('disconnect', async (ctx) => {
    const userId = String(ctx.from.id);
    try {
      await axios.delete(`${INTERNAL}/auth/token`, { params: { user_id: userId } });
      ctx.reply(`✅ Your Spotify account has been disconnected.\n\nUse /connect to link it again.`);
    } catch {
      ctx.reply(`⚠️ Could not disconnect. Try again later.`);
    }
  });

  bot.command('now', handleNow);
  bot.command('recent', handleRecent);
  bot.command('stats', handleStats);

  bot.inlineQuery(/.*/, async (ctx) => {
    const userId = String(ctx.from.id);
    try {
      const { data } = await axios.get(`${INTERNAL}/api/now-playing`, { params: { user_id: userId } });
      let track, spotifyUrl;

      if (data.is_playing && data.track) {
        track = { ...data.track, isPlaying: true };
      } else if (data.last_played) {
        track = { ...data.last_played, isPlaying: false };
      } else {
        return ctx.answerInlineQuery([]);
      }

      spotifyUrl = `https://open.spotify.com/track/${track.track_id}`;

      const userName = ctx.from.username || ctx.from.first_name || 'Unknown';
      const profilePhotoBuffer = await fetchProfilePhoto(ctx, userId);

      const imgBuffer = await generateNowPlayingCard({
        trackName: track.track_name,
        artistName: track.artist_name,
        albumName: track.album_name,
        albumArt: track.album_art,
        isPlaying: track.isPlaying,
        progressMs: track.progress_ms,
        durationMs: track.duration_ms,
        userName,
        profilePhotoBuffer,
      });

      const cacheKey = `${track.track_name}|${track.artist_name}`;
      let fileId = fileIdCache.get(cacheKey);

      if (!fileId) {
        const sent = await ctx.api.sendPhoto(ctx.from.id, new InputFile(imgBuffer, 'card.png'));
        fileId = sent.photo[sent.photo.length - 1].file_id;
        ctx.api.deleteMessage(ctx.from.id, sent.message_id).catch(() => {});
        fileIdCache.set(cacheKey, fileId);
        setTimeout(() => fileIdCache.delete(cacheKey), 600000); // 10 min TTL
      }

      await ctx.answerInlineQuery([{
        type: 'photo',
        id: '1',
        photo_file_id: fileId,
        reply_markup: { inline_keyboard: [[{ text: '▶ Play on Spotify', url: spotifyUrl }]] },
      }], { cache_time: 0 });
    } catch (err) {
      console.error('[bot] Inline error:', err.message);
      await ctx.answerInlineQuery([]);
    }
  });

  bot.catch((err) => {
    console.error('[bot] Error in handler:', err.message);
  });

  return bot;
}

module.exports = { createBot };
