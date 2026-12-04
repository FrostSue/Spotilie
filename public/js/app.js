let currentTab = 'now';
let progressInterval = null;
let progress = 0;
let duration = 0;

function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function formatDate(ts) {
  const d = new Date(ts);
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString();
}

async function fetchNowPlaying() {
  const res = await fetch('/api/now-playing');
  const data = await res.json();
  renderNowPlaying(data);
}

function renderNowPlaying(data) {
  const art = document.getElementById('album-art');
  const trackName = document.getElementById('track-name');
  const artistName = document.getElementById('artist-name');
  const albumName = document.getElementById('album-name');
  const statusLabel = document.getElementById('status-label');
  const eq = document.getElementById('equalizer');
  const fill = document.getElementById('progress-fill');

  if (data.is_playing) {
    const t = data.track;
    art.src = t.album_art || '';
    trackName.textContent = t.track_name;
    artistName.textContent = t.artist_name;
    albumName.textContent = t.album_name;
    statusLabel.textContent = '▶ Now playing';
    eq.classList.add('active');
    progress = t.progress_ms;
    duration = t.duration_ms;
    document.getElementById('duration-time').textContent = formatTime(duration);
    if (progressInterval) clearInterval(progressInterval);
    progressInterval = setInterval(() => {
      progress = Math.min(progress + 1000, duration);
      fill.style.width = `${(progress / duration) * 100}%`;
      document.getElementById('progress-time').textContent = formatTime(progress);
    }, 1000);
    fill.style.width = `${(progress / duration) * 100}%`;
    document.getElementById('progress-time').textContent = formatTime(progress);
  } else {
    eq.classList.remove('active');
    if (progressInterval) clearInterval(progressInterval);
    fill.style.width = '0%';
    statusLabel.textContent = '◼ Last played';
    const last = data.last_played;
    if (last) {
      art.src = last.album_art || '';
      trackName.textContent = last.track_name;
      artistName.textContent = last.artist_name;
      albumName.textContent = last.album_name;
    }
  }
}

async function fetchRecent() {
  const res = await fetch('/api/recently-played?limit=20');
  const items = await res.json();
  const list = document.getElementById('recent-list');
  list.innerHTML = items.map(t => `
    <div class="track-item">
      <img class="thumb" src="${t.album_art || ''}" alt="">
      <div class="info">
        <div class="name">${t.track_name}</div>
        <div class="sub">${t.artist_name} · ${t.album_name}</div>
      </div>
      <span class="plays">${formatDate(t.played_at)}</span>
    </div>
  `).join('');
}

async function fetchStats(period) {
  const res = await fetch(`/api/stats?period=${period}`);
  const data = await res.json();

  document.getElementById('total-plays').textContent = data.totalPlays;
  document.getElementById('total-minutes').textContent = data.totalMinutes;

  document.getElementById('top-tracks').innerHTML = data.topTracks.map(t => `
    <div class="track-item">
      <img class="thumb" src="${t.album_art || ''}" alt="">
      <div class="info">
        <div class="name">${t.track_name}</div>
        <div class="sub">${t.artist_name}</div>
      </div>
      <span class="plays">${t.play_count}×</span>
    </div>
  `).join('');

  document.getElementById('top-artists').innerHTML = data.topArtists.map(a => `
    <div class="artist-item">
      <span class="artist-name">${a.artist_name}</span>
      <span class="artist-plays">${a.play_count} plays</span>
    </div>
  `).join('');
}

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTab = tab.dataset.tab;

    const nowSection = document.getElementById('now-playing');
    const recentSection = document.getElementById('recent-section');
    const statsSection = document.getElementById('stats-section');

    if (currentTab === 'now') {
      nowSection.style.display = 'flex';
      recentSection.style.display = 'block';
      statsSection.classList.add('hidden');
      fetchRecent();
    } else {
      nowSection.style.display = 'none';
      recentSection.style.display = 'none';
      statsSection.classList.remove('hidden');
      fetchStats(currentTab === 'daily' ? 'daily' : currentTab === 'weekly' ? 'weekly' : 'monthly');
    }
  });
});

fetchNowPlaying();
fetchRecent();
setInterval(fetchNowPlaying, 15000);
