from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.database import get_db
from app.db.models import Artist, Song
from app.schemas import LikeRequest, SongOut
from app.api.auth import get_access_token

router = APIRouter(tags=["likes"])


@router.post("/like", response_model=SongOut, status_code=201)
async def like_song(
    body: LikeRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Prevent duplicate likes
    existing = await db.execute(
        select(Song).where(Song.title == body.title, Song.artist == body.artist)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Song already liked")

    # Save to local DB
    song = Song(
        title=body.title,
        artist=body.artist,
        genre=body.genre,
        lastfm_url=body.lastfm_url,
        spotify_id=body.spotify_id,
        preview_url=body.preview_url,
        album_art=body.album_art,
    )
    db.add(song)

    # Also add artist to repo if not present
    if body.artist:
        existing_artist = await db.execute(
            select(Artist).where(Artist.name == body.artist)
        )
        if not existing_artist.scalar_one_or_none():
            db.add(Artist(name=body.artist, source="liked"))

    await db.commit()
    await db.refresh(song)

    # Optionally sync to Spotify
    if body.spotify_id:
        from main import spotify_client
        access_token = await get_access_token(request)
        print(f"[like] spotify_id={body.spotify_id} has_token={bool(access_token)} has_client={bool(spotify_client)}", flush=True)
        if access_token and spotify_client:
            result = await spotify_client.like_track(access_token, body.spotify_id)
            print(f"[like] Spotify like_track result={result}", flush=True)
        else:
            print(f"[like] Skipping Spotify sync — no session or client", flush=True)
    else:
        print(f"[like] No spotify_id on song '{body.title}', skipping Spotify sync", flush=True)

    return song


@router.delete("/like/{song_id}", status_code=204)
async def unlike_song(
    song_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Song).where(Song.id == song_id))
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="Song not found")

    # Optionally remove from Spotify
    if song.spotify_id:
        from main import spotify_client
        access_token = await get_access_token(request)
        if access_token and spotify_client:
            await spotify_client.unlike_track(access_token, song.spotify_id)

    await db.delete(song)
    await db.commit()
