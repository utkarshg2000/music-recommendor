from __future__ import annotations
import os
from contextlib import asynccontextmanager
from typing import Optional
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.db.database import init_db
from app.services.lastfm import LastFmClient
from app.services.spotify import SpotifyClient
from app.api import auth, recommendations, repository, likes

# Global service instances
lastfm_client: LastFmClient | None = None
spotify_client: SpotifyClient | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global lastfm_client, spotify_client

    await init_db()

    api_key = os.getenv("LASTFM_API_KEY", "")
    if api_key:
        lastfm_client = LastFmClient(api_key)

    client_id = os.getenv("SPOTIFY_CLIENT_ID", "")
    redirect_uri = os.getenv("SPOTIFY_REDIRECT_URI", "http://127.0.0.1:8000/auth/spotify/callback")
    if client_id:
        spotify_client = SpotifyClient(client_id, redirect_uri)

    yield

    if lastfm_client:
        await lastfm_client.aclose()
    if spotify_client:
        await spotify_client.aclose()


app = FastAPI(title="Music Recommender API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(recommendations.router)
app.include_router(repository.router)
app.include_router(likes.router)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "lastfm_configured": lastfm_client is not None,
        "spotify_configured": spotify_client is not None,
    }


@app.get("/debug/spotify")
async def debug_spotify(request: Request):
    import httpx
    from app.api.auth import get_access_token
    token = await get_access_token(request)
    if not token:
        return {"error": "no session"}

    results = {}
    async with httpx.AsyncClient(timeout=10.0) as client:
        for label, method, url, kwargs in [
            ("me",              "GET",  "https://api.spotify.com/v1/me",                          {}),
            ("me_tracks_read",  "GET",  "https://api.spotify.com/v1/me/tracks",                   {"params": {"limit": 1}}),
            ("me_tracks_write", "PUT",  "https://api.spotify.com/v1/me/tracks",                   {"json": {"ids": ["7ouMYWpwJ422jRcDASZB7P"]}}),
        ]:
            r = await getattr(client, method.lower())(
                url,
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                **kwargs,
            )
            results[label] = {"status": r.status_code, "body": r.text[:200]}

    return results
