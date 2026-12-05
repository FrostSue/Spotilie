const { InlineKeyboard } = require('grammy');
const { getRecentlyPlayed } = require('../api');
const { sendAuthPrompt } = require('./now');

async function handleRecent(ctx) {
  const userId = String(ctx.from.id);
  try {
    const items = await getRecentlyPlayed(userId, 5);
    if (!items.length) return ctx.reply('No recent plays found. Start listening on Spotify!');

    const lines = items.map((t, i) => {
      const ago = getTimeAgo(t.played_at);
      return `${i + 1}. <b>${escapeHtml(t.track_name)}</b>\n   ${escapeHtml(t.artist_name)} · ${ago}`;
    });

    const keyboard = new InlineKeyboard();
    items.forEach((t, i) => {
      keyboard.url(`${i + 1}. ${t.track_name.substring(0, 20)}`, `https://open.spotify.com/track/${t.track_id}`);
      if (i % 2 === 1 || i === items.length - 1) keyboard.row();
    });

    await ctx.reply(`🎵 <b>Recent plays</b>\n\n${lines.join('\n\n')}`, {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  } catch (err) {
    if (err.response?.status === 400) return sendAuthPrompt(ctx, userId);
    await ctx.reply(`Error: ${err.message}`);
  }
}

function getTimeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(ts).toLocaleDateString();
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = { handleRecent };
