from __future__ import annotations
import httpx
import base64
import json
from typing import Any, List, Optional

SPOTIFY_AUTH_URL = "https://accounts.spotify.com/authorize"
SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token"
SPOTIFY_API_BASE = "https://api.spotify.com/v1"


class SpotifyClient:
    def __init__(self, client_id: str, redirect_uri: str):
        self.client_id = client_id
        self.redirect_uri = redirect_uri
        self._client = httpx.AsyncClient(timeout=10.0)

    def get_auth_url(self, code_challenge: str, state: str) -> str:
        params = {
            "client_id": self.client_id,
            "response_type": "code",
            "redirect_uri": self.redirect_uri,
            "code_challenge_method": "S256",
            "code_challenge": code_challenge,
            "state": state,
            "scope": "user-library-read user-library-modify user-read-private user-read-email",
        }
        query = "&".join(f"{k}={v}" for k, v in params.items())
        return f"{SPOTIFY_AUTH_URL}?{query}"

    async def exchange_code(self, code: str, code_verifier: str) -> dict[str, Any]:
        response = await self._client.post(
            SPOTIFY_TOKEN_URL,
            data={
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": self.redirect_uri,
                "client_id": self.client_id,
                "code_verifier": code_verifier,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        response.raise_for_status()
        return response.json()

    async def refresh_token(self, refresh_token: str) -> dict[str, Any]:
        response = await self._client.post(
            SPOTIFY_TOKEN_URL,
            data={
                "grant_type": "refresh_token",
                "refresh_token": refresh_token,
                "client_id": self.client_id,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        response.raise_for_status()
        return response.json()

    async def get_current_user(self, access_token: str) -> dict[str, Any]:
        response = await self._client.get(
            f"{SPOTIFY_API_BASE}/me",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if not response.is_success:
            print(f"[Spotify /me] status={response.status_code} body={response.text}", flush=True)
        response.raise_for_status()
        return response.json()

    async def get_liked_songs(self, access_token: str, limit: int = 50) -> list[dict]:
        all_tracks = []
        url = f"{SPOTIFY_API_BASE}/me/tracks"
        params = {"limit": min(limit, 50)}

        while url and len(all_tracks) < limit:
            response = await self._client.get(
                url,
                headers={"Authorization": f"Bearer {access_token}"},
                params=params if url == f"{SPOTIFY_API_BASE}/me/tracks" else {},
            )
            response.raise_for_status()
            data = response.json()
            items = data.get("items", [])
            all_tracks.extend(items)
            url = data.get("next")

        return all_tracks[:limit]

    async def like_track(self, access_token: str, spotify_id: str) -> bool:
        try:
            response = await self._client.put(
                f"{SPOTIFY_API_BASE}/me/tracks",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={"ids": [spotify_id]},
            )
            print(f"[Spotify like_track] status={response.status_code} body={response.text[:200]}", flush=True)
            return response.status_code in (200, 204)
        except Exception as e:
            print(f"[Spotify like_track] exception: {e}", flush=True)
            return False

    async def unlike_track(self, access_token: str, spotify_id: str) -> bool:
        try:
            response = await self._client.request(
                "DELETE",
                f"{SPOTIFY_API_BASE}/me/tracks",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={"ids": [spotify_id]},
            )
            return response.status_code == 200 or response.status_code == 204
        except Exception:
            return False

    async def search_track(self, access_token: str, title: str, artist: str) -> dict | None:
        try:
            query = f"track:{title} artist:{artist}"
            response = await self._client.get(
                f"{SPOTIFY_API_BASE}/search",
                headers={"Authorization": f"Bearer {access_token}"},
                params={"q": query, "type": "track", "limit": 1},
            )
            response.raise_for_status()
            data = response.json()
            items = data.get("tracks", {}).get("items", [])
            if items:
                return items[0]
        except Exception:
            pass
        return None

    async def aclose(self):
        await self._client.aclose()
