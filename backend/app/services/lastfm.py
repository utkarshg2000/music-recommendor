from __future__ import annotations
import httpx
from typing import Any, List

LASTFM_BASE = "https://ws.audioscrobbler.com/2.0/"


class LastFmClient:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self._client = httpx.AsyncClient(timeout=10.0)

    async def _get(self, method: str, **params) -> dict[str, Any]:
        response = await self._client.get(
            LASTFM_BASE,
            params={
                "method": method,
                "api_key": self.api_key,
                "format": "json",
                **params,
            },
        )
        response.raise_for_status()
        return response.json()

    async def get_artist_top_tracks(self, artist: str, limit: int = 5) -> list[dict]:
        try:
            data = await self._get("artist.getTopTracks", artist=artist, limit=limit)
            tracks = data.get("toptracks", {}).get("track", [])
            return [self._normalize_track(t) for t in tracks]
        except Exception:
            return []

    async def get_similar_artists(self, artist: str, limit: int = 3) -> list[str]:
        try:
            data = await self._get("artist.getSimilar", artist=artist, limit=limit)
            similar = data.get("similarartists", {}).get("artist", [])
            return [a["name"] for a in similar]
        except Exception:
            return []

    async def get_artist_top_tags(self, artist: str) -> list[str]:
        try:
            data = await self._get("artist.getTopTags", artist=artist)
            tags = data.get("toptags", {}).get("tag", [])
            return [t["name"].lower() for t in tags[:5]]
        except Exception:
            return []

    async def get_track_info(self, artist: str, track: str) -> dict:
        try:
            data = await self._get("track.getInfo", artist=artist, track=track)
            return data.get("track", {})
        except Exception:
            return {}

    def _normalize_track(self, track: dict) -> dict:
        images = track.get("image", [])
        album_art = None
        for img in reversed(images):
            if img.get("#text"):
                album_art = img["#text"]
                break
        return {
            "title": track.get("name", ""),
            "artist": track.get("artist", {}).get("name", "") if isinstance(track.get("artist"), dict) else track.get("artist", ""),
            "lastfm_url": track.get("url", ""),
            "album_art": album_art,
            "playcount": int(track.get("playcount", 0) or 0),
        }

    async def aclose(self):
        await self._client.aclose()
