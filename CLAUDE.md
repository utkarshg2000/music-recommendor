# Music Recommender — Project Guide

## Stack
- **Backend**: Python 3.11+ · FastAPI · SQLAlchemy (async) · SQLite (aiosqlite)
- **Frontend**: Node 18+ · React 18 · Vite 5 · React Router 6 · Axios
- **External APIs**: Last.fm API · Spotify Web API (OAuth 2 PKCE)

---

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # fill in your API keys
uvicorn main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev    # Vite dev server → http://localhost:5173
```

---

## Environment Variables (`backend/.env`)

| Variable | Description |
|---|---|
| `LASTFM_API_KEY` | Get from https://www.last.fm/api/account/create |
| `SPOTIFY_CLIENT_ID` | Get from https://developer.spotify.com/dashboard |
| `SPOTIFY_REDIRECT_URI` | Must be `http://localhost:8000/auth/spotify/callback` |
| `SECRET_KEY` | Any random string, used for session cookie signing |

**Spotify Dashboard setup**: Add `http://localhost:8000/auth/spotify/callback` to *Redirect URIs* in your app settings.

---

## Project Structure

```
music-recommendor/
├── backend/
│   ├── main.py                  # FastAPI app + global service instances
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── api/
│       │   ├── auth.py          # Spotify PKCE OAuth + session management
│       │   ├── recommendations.py
│       │   ├── repository.py    # CRUD for artists/genres + Spotify import
│       │   └── likes.py         # Like / unlike songs
│       ├── services/
│       │   ├── lastfm.py        # Async Last.fm API client
│       │   ├── spotify.py       # Async Spotify API client
│       │   └── recommender.py   # Core recommendation logic
│       ├── db/
│       │   ├── database.py      # SQLAlchemy async engine + session
│       │   └── models.py        # Artist, Genre, Song ORM models
│       └── schemas.py           # Pydantic request/response models
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js           # Dev proxy → localhost:8000
│   └── src/
│       ├── App.jsx              # Router + nav header
│       ├── main.jsx
│       ├── pages/
│       │   ├── Onboarding.jsx   # Seed artists/genres + Spotify connect
│       │   ├── Home.jsx         # 10 recommendations + player
│       │   └── Repository.jsx   # Manage artists/genres/songs
│       ├── components/
│       │   ├── SongCard.jsx     # Card with play + like buttons
│       │   ├── MusicPlayer.jsx  # Fixed bottom player (30s preview)
│       │   └── SpotifyConnect.jsx
│       └── services/
│           └── api.js           # All Axios calls to FastAPI
│
├── music-recommendor.postman_collection.json
└── CLAUDE.md
```

---

## API Reference

| Method | Path | Description |
|---|---|---|
| GET | /health | Service health + config check |
| GET | /auth/spotify/login | Redirect to Spotify OAuth |
| GET | /auth/spotify/callback | Exchange PKCE code for tokens |
| GET | /auth/me | Current Spotify auth status |
| POST | /auth/logout | Clear session |
| GET | /recommendations | Get 10 recommended songs |
| GET | /repository/artists | List artists |
| POST | /repository/artists | Add artist `{"name": "..."}` |
| DELETE | /repository/artists/{id} | Remove artist |
| GET | /repository/genres | List genres |
| POST | /repository/genres | Add genre `{"name": "..."}` |
| DELETE | /repository/genres/{id} | Remove genre |
| GET | /repository/songs | List liked songs |
| POST | /repository/import-spotify | Import liked songs from Spotify |
| POST | /like | Like a song (saves to DB + Spotify) |
| DELETE | /like/{song_id} | Unlike a song |

---

## How the Recommender Works

1. Load all artists from SQLite repository
2. For each artist → call `artist.getTopTracks` (Last.fm) for top 5 tracks
3. For each artist → call `artist.getSimilar` (Last.fm) to expand the artist pool (up to 3 similar per seed)
4. Enrich tracks with Spotify data (preview URL, album art) if Spotify is connected
5. Rank by: has preview URL > has Spotify ID > random noise (for variety)
6. Exclude already-liked songs, deduplicate, return top 10

---

## Spotify OAuth Flow (PKCE)

1. Frontend navigates to `/auth/spotify/login`
2. Backend generates code_verifier + code_challenge, stores in session cookie
3. Backend redirects user to Spotify authorization page
4. Spotify redirects to `/auth/spotify/callback?code=...`
5. Backend exchanges code + verifier for access + refresh tokens
6. Tokens stored in server-side session (in-memory dict keyed by session cookie)
7. Frontend redirected to `http://localhost:5173?spotify=connected`

---

## Notes & Gotchas

- **No Spotify Premium needed** — only uses 30-second preview URLs and library read/write
- **Last.fm API key is required** for recommendations to work; Spotify is optional
- The session store is **in-memory** — restarting the backend clears all sessions
- SQLite database file `music_recommender.db` is created automatically on first run in `backend/`
- The Vite dev server proxies all `/auth`, `/recommendations`, `/repository`, `/like`, `/health` requests to port 8000
