(function () {
  const BASE = document.currentScript?.src?.replace('/widget/embed.js', '') || '';

  const style = document.createElement('style');
  style.textContent = `
    .spotilie-widget { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a1a; border-radius: 12px; padding: 16px; display: flex; align-items: center; gap: 14px; max-width: 340px; border: 1px solid #2a2a2a; }
    .spotilie-widget .sw-art { width: 54px; height: 54px; border-radius: 6px; object-fit: cover; background: #242424; flex-shrink: 0; }
    .spotilie-widget .sw-info { min-width: 0; flex: 1; }
    .spotilie-widget .sw-status { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #1DB954; margin-bottom: 4px; }
    .spotilie-widget .sw-track { font-size: 14px; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .spotilie-widget .sw-artist { font-size: 12px; color: #b3b3b3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .spotilie-widget .sw-bar { height: 2px; background: #2a2a2a; border-radius: 1px; margin-top: 8px; overflow: hidden; }
    .spotilie-widget .sw-fill { height: 100%; background: #1DB954; border-radius: 1px; transition: width 1s linear; }
  `;
  document.head.appendChild(style);

  const container = document.querySelector('[data-spotilie]') || document.currentScript.parentElement;
  container.innerHTML = `
    <div class="spotilie-widget">
      <img class="sw-art" src="" alt="">
      <div class="sw-info">
        <div class="sw-status">Loading...</div>
        <div class="sw-track">—</div>
        <div class="sw-artist">—</div>
        <div class="sw-bar"><div class="sw-fill" style="width:0%"></div></div>
      </div>
    </div>
  `;

  async function update() {
    try {
      const res = await fetch(`${BASE}/api/now-playing`);
      const data = await res.json();
      const art = container.querySelector('.sw-art');
      const status = container.querySelector('.sw-status');
      const track = container.querySelector('.sw-track');
      const artist = container.querySelector('.sw-artist');
      const fill = container.querySelector('.sw-fill');

      if (data.is_playing) {
        const t = data.track;
        art.src = t.album_art || '';
        status.textContent = '▶ Now playing';
        track.textContent = t.track_name;
        artist.textContent = t.artist_name;
        fill.style.width = `${(t.progress_ms / t.duration_ms) * 100}%`;
      } else {
        const last = data.last_played;
        status.textContent = '◼ Last played';
        if (last) { art.src = last.album_art || ''; track.textContent = last.track_name; artist.textContent = last.artist_name; }
        fill.style.width = '0%';
      }
    } catch (e) { /* silent */ }
  }

  update();
  setInterval(update, 15000);
})();
