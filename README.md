# Spotilie

Real-time Spotify stats tracker with live dashboard, embeddable widget, and GitHub README badge.

[![Now Playing](https://your-domain.com/badge/now-playing.svg)](https://your-domain.com)

## Features

- **Live now-playing** — polls Spotify every 30 seconds, zero duplicates
- **Daily / weekly / monthly stats** — top tracks, top artists, total listening time
- **Embeddable widget** — drop one `<script>` tag on any page
- **GitHub README badge** — dynamic SVG, always current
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
# Fill in .env with your Spotify credentials
npm start
```

Then open `http://localhost:3000/auth/login` to authorize your Spotify account.

## Environment Variables

| Variable | Description |
|---|---|
| `SPOTIFY_CLIENT_ID` | Your Spotify app client ID |
| `SPOTIFY_CLIENT_SECRET` | Your Spotify app client secret |
| `SPOTIFY_REDIRECT_URI` | OAuth callback URL (default: `http://127.0.0.1:3000/auth/callback`) |
| `PORT` | Server port (default: 3000) |
| `DB_PATH` | SQLite database path (default: `./data/spotilie.db`) |

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/now-playing` | Current or last played track |
| `GET /api/recently-played?limit=N` | Play history (max 50) |
| `GET /api/stats?period=daily\|weekly\|monthly` | Aggregated stats |
| `GET /widget/data` | Widget data bundle |
| `GET /badge/now-playing.svg` | GitHub README SVG badge |

## Embeddable Widget

```html
<script src="https://your-domain.com/widget/embed.js"></script>
```

## License

MIT
