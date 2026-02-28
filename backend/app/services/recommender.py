from __future__ import annotations
import random
from typing import List, Set, Optional
from app.services.lastfm import LastFmClient
from app.services.spotify import SpotifyClient
from app.schemas import RecommendedSong


async def get_recommendations(
    artists: list[str],
    genres: list[str],
    liked_titles: set[str],
    lastfm: LastFmClient,
    spotify_client: SpotifyClient | None,
    access_token: str | None,
    limit: int = 10,
) -> list[RecommendedSong]:
    candidates: list[dict] = []
    seen_keys: set[str] = set()

    # Expand artists with similar ones from Last.fm
    expanded_artists = list(artists)
    for artist in artists[:5]:  # limit API calls
        similar = await lastfm.get_similar_artists(artist, limit=3)
        expanded_artists.extend(similar)

    # Deduplicate expanded artists
    seen_artists: set[str] = set()
    unique_artists = []
    for a in expanded_artists:
        key = a.lower()
        if key not in seen_artists:
            seen_artists.add(key)
            unique_artists.append(a)

    # Fetch top tracks for each artist
    for artist in unique_artists[:15]:  # cap to avoid too many requests
        tracks = await lastfm.get_artist_top_tracks(artist, limit=5)
        for track in tracks:
            key = f"{track['title'].lower()}::{track['artist'].lower()}"
            if key not in seen_keys and track["title"].lower() not in liked_titles:
                seen_keys.add(key)
                candidates.append(track)

    # Enrich with Spotify preview URLs if connected
    if spotify_client and access_token:
        enriched = []
        for candidate in candidates[:30]:  # only enrich top candidates
            spotify_track = await spotify_client.search_track(
                access_token, candidate["title"], candidate["artist"]
            )
            if spotify_track:
                candidate["spotify_id"] = spotify_track.get("id")
                candidate["preview_url"] = spotify_track.get("preview_url")
                images = spotify_track.get("album", {}).get("images", [])
                if images and not candidate.get("album_art"):
                    candidate["album_art"] = images[0].get("url")
            enriched.append(candidate)
        candidates = enriched + candidates[30:]

    # Score and rank: prefer tracks with preview URLs
    def score(track: dict) -> float:
        s = 0.0
        if track.get("preview_url"):
            s += 10.0
        if track.get("spotify_id"):
            s += 5.0
        s += random.random() * 3.0  # add randomness for variety
        return s

    candidates.sort(key=score, reverse=True)

    # Build output
    results = []
    for c in candidates[:limit]:
        results.append(
            RecommendedSong(
                title=c.get("title", ""),
                artist=c.get("artist", ""),
                genre=c.get("genre"),
                lastfm_url=c.get("lastfm_url"),
                spotify_id=c.get("spotify_id"),
                preview_url=c.get("preview_url"),
                album_art=c.get("album_art"),
            )
        )

    return results
