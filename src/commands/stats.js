const { InlineKeyboard } = require('grammy');
const { getStats } = require('../api');
const { sendAuthPrompt } = require('./now');

async function handleStats(ctx) {
  const userId = String(ctx.from.id);
  try {
    const data = await getStats(userId, 'weekly');
    const top3 = data.topTracks.slice(0, 3).map((t, i) => `${i + 1}. <b>${escapeHtml(t.track_name)}</b> — ${t.play_count}x`).join('\n');
    const top3artists = data.topArtists.slice(0, 3).map((a, i) => `${i + 1}. ${escapeHtml(a.artist_name)} — ${a.play_count} plays`).join('\n');

    const msg = `📊 <b>This week</b>\n\n🎵 ${data.totalPlays} plays · ${data.totalMinutes} min\n\n🎸 Top tracks:\n${top3 || '—'}\n\n👤 Top artists:\n${top3artists || '—'}`;

    const keyboard = new InlineKeyboard()
      .url('Open Spotify', 'https://open.spotify.com');

    await ctx.reply(msg, { parse_mode: 'HTML', reply_markup: keyboard });
  } catch (err) {
    if (err.response?.status === 400) return sendAuthPrompt(ctx, userId);
    await ctx.reply(`Error: ${err.message}`);
  }
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = { handleStats };
