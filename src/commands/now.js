const axios = require('axios');
const { InputFile, InlineKeyboard } = require('grammy');
const { getNowPlaying } = require('../api');
const { generateNowPlayingCard } = require('../card');

async function fetchProfilePhoto(ctx, userId) {
  try {
    const photos = await ctx.api.getUserProfilePhotos(Number(userId), { limit: 1 });
    if (!photos.photos || !photos.photos.length) return null;
    const fileId = photos.photos[0][photos.photos[0].length - 1].file_id;
    const file = await ctx.api.getFile(fileId);
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const url = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
    const { data } = await axios.get(url, { responseType: 'arraybuffer' });
    return Buffer.from(data);
  } catch {
    return null;
  }
}

async function handleNow(ctx) {
  const userId = String(ctx.from.id);
  const userName = ctx.from.username || ctx.from.first_name || 'Unknown';

  try {
    const data = await getNowPlaying(userId);
    let track;

    if (data.is_playing) {
      track = { ...data.track, isPlaying: true };
    } else if (data.last_played) {
      track = { ...data.last_played, isPlaying: false };
    } else {
      return ctx.reply('Nothing has been played yet. Start listening on Spotify!');
    }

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

    const keyboard = new InlineKeyboard()
      .url('▶ Play on Spotify', `https://open.spotify.com/track/${track.track_id}`);

    await ctx.replyWithPhoto(new InputFile(imgBuffer, 'now-playing.png'), {
      reply_markup: keyboard,
    });
  } catch (err) {
    if (err.response?.status === 400 || err.message?.includes('Not authenticated')) {
      return sendAuthPrompt(ctx, userId);
    }
    await ctx.reply(`Error: ${err.message}`);
  }
}

function sendAuthPrompt(ctx, userId) {
  const PUBLIC_URL = process.env.WEBHOOK_DOMAIN || process.env.SPOTILIE_API_URL || `http://localhost:${process.env.PORT || 3000}`;
  const keyboard = new InlineKeyboard()
    .url('🔗  Connect Spotify', `${PUBLIC_URL}/auth/login?user_id=${userId}`);
  return ctx.reply(
    `🎵 <b>Spotify not connected</b>\n\nConnect your account to start tracking your music.`,
    { parse_mode: 'HTML', reply_markup: keyboard }
  );
}

module.exports = { handleNow, sendAuthPrompt, fetchProfilePhoto };
