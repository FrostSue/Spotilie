const { createCanvas, loadImage } = require('@napi-rs/canvas');

const CARD_W = 600;
const CARD_H = 250;
const ART_W = 250;

async function generateNowPlayingCard({
  trackName, artistName, albumName, albumArt,
  isPlaying, progressMs, durationMs,
  userName, profilePhotoBuffer,
}) {
  const canvas = createCanvas(CARD_W, CARD_H);
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_W, CARD_H, 18);
  ctx.clip();

  ctx.fillStyle = '#121212';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  if (albumArt) {
    try {
      const img = await loadImage(albumArt);

      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.filter = 'blur(28px)';
      ctx.drawImage(img, -20, -20, CARD_W + 40, CARD_H + 40);
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, ART_W, CARD_H);
      ctx.clip();
      ctx.drawImage(img, 0, 0, ART_W, CARD_H);
      ctx.restore();

      const grad = ctx.createLinearGradient(ART_W - 50, 0, ART_W + 10, 0);
      grad.addColorStop(0, 'rgba(18,18,18,0)');
      grad.addColorStop(1, 'rgba(18,18,18,0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(ART_W - 50, 0, 60, CARD_H);
    } catch (_) {}
  }

  ctx.fillStyle = 'rgba(18,18,18,0.55)';
  ctx.fillRect(ART_W, 0, CARD_W - ART_W, CARD_H);

  const TX = ART_W + 18;

  if (profilePhotoBuffer) {
    try {
      const profileImg = await loadImage(profilePhotoBuffer);
      const pSize = 44;
      const pX = CARD_W - pSize - 14;
      const pY = 14;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pX + pSize / 2, pY + pSize / 2, pSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(profileImg, pX, pY, pSize, pSize);
      ctx.restore();
    } catch (_) {}
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px sans-serif';
  const maxNameW = profilePhotoBuffer ? CARD_W - TX - 70 : CARD_W - TX - 16;
  ctx.fillText(truncate(ctx, userName || 'Unknown', maxNameW), TX, 50);

  ctx.fillStyle = '#AAAAAA';
  ctx.font = '400 14px sans-serif';
  ctx.fillText('is listening to', TX, 72);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px sans-serif';
  ctx.fillText(truncate(ctx, trackName, CARD_W - TX - 16), TX, 120);

  ctx.fillStyle = '#B3B3B3';
  ctx.font = '500 16px sans-serif';
  ctx.fillText(truncate(ctx, artistName, CARD_W - TX - 16), TX, 148);

  ctx.fillStyle = '#737373';
  ctx.font = '400 14px sans-serif';
  ctx.fillText(truncate(ctx, albumName, CARD_W - TX - 16), TX, 172);

  const barX = TX, barY = 205, barW = CARD_W - TX - 18, barH = 4;
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 2);
  ctx.fill();

  if (progressMs && durationMs) {
    const pct = Math.min(progressMs / durationMs, 1);
    ctx.fillStyle = '#1DB954';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * pct, barH, 2);
    ctx.fill();
  }

  const fmtTime = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  if (progressMs && durationMs) {
    ctx.fillStyle = '#737373';
    ctx.font = '400 11px sans-serif';
    ctx.fillText(fmtTime(progressMs), barX, barY + 16);
    ctx.textAlign = 'right';
    ctx.fillText(fmtTime(durationMs), barX + barW, barY + 16);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#1DB954';
  ctx.font = '700 11px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Spotilie', CARD_W - 10, CARD_H - 6);
  ctx.textAlign = 'left';

  ctx.restore();

  return canvas.toBuffer('image/png');
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 0 && ctx.measureText(t + '…').width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + '…';
}

module.exports = { generateNowPlayingCard };
