# Spotilie

> Real-time Spotify music tracker — live dashboard, embeddable widget, GitHub README badge, and SQLite history.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- **Live now-playing** — polls Spotify every 30 seconds, deduplicates automatically
- **Daily / weekly / monthly stats** — top tracks, top artists, total listening time
- **Embeddable widget** — one `<script>` tag, auto-refreshes every 15 seconds
- **Minimal text embed** — iframe a simple track name link anywhere
- **GitHub README badge** — dynamic SVG badge, always current
- **SQLite storage** — WAL mode, no external database needed
- **OAuth2 auto-refresh** — tokens rotate silently in the background

## Stack

- Node.js 20+, Express.js
- SQLite via `better-sqlite3`
- Spotify Web API (direct — no Last.fm)

## Setup

```bash
git clone https://github.com/FrostSue/Spotilie.git
cd Spotilie
npm install
cp .env.example .env
# Edit .env with your Spotify credentials
npm start
```

Open `http://localhost:3000/auth/login` to authorize your Spotify account.

## Environment Variables

| Variable | Description |
|---|---|
| `SPOTIFY_CLIENT_ID` | Your Spotify app client ID |
| `SPOTIFY_CLIENT_SECRET` | Your Spotify app client secret |
| `SPOTIFY_REDIRECT_URI` | OAuth callback URL (e.g. `http://127.0.0.1:3000/auth/callback`) |
| `PORT` | Server port (default: `3000`) |
| `DB_PATH` | SQLite database path (default: `./data/spotilie.db`) |

## API

| Endpoint | Description |
|---|---|
| `GET /api/now-playing` | Current or last played track |
| `GET /api/recently-played?limit=N` | Play history (max 50) |
| `GET /api/stats?period=daily\|weekly\|monthly` | Aggregated stats |
| `GET /badge/now-playing.svg` | GitHub README SVG badge |
| `GET /embed/now` | Minimal iframe embed (track name + Spotify link) |
| `GET /embed/now.json` | JSON: track name + Spotify URL |
| `GET /widget/data` | Full widget data bundle |

## Embeds

**Full widget** — album art, progress bar, auto-refresh:
```html
<script src="https://your-domain.com/widget/embed.js"></script>
```

**Minimal text link** — just the track name as a Spotify link:
```html
<iframe src="https://your-domain.com/embed/now"
  width="300" height="20" frameborder="0"
  style="border:none;background:transparent"></iframe>
```

**GitHub README badge:**
```markdown
[![Now Playing](https://your-domain.com/badge/now-playing.svg)](https://your-domain.com)
```

## License

[MIT](LICENSE) © FrostSue
