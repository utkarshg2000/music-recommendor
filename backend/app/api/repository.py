from __future__ import annotations
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.db.database import get_db
from app.db.models import Artist, Genre, Song
from app.schemas import ArtistCreate, ArtistOut, GenreCreate, GenreOut, SongOut
from app.api.auth import get_access_token

router = APIRouter(prefix="/repository", tags=["repository"])


# --- Artists ---

@router.get("/artists", response_model=List[ArtistOut])
async def list_artists(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Artist).order_by(Artist.name))
    return result.scalars().all()


@router.post("/artists", response_model=ArtistOut, status_code=201)
async def add_artist(body: ArtistCreate, db: AsyncSession = Depends(get_db)):
    # Check duplicate
    existing = await db.execute(select(Artist).where(Artist.name == body.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Artist already in repository")
    artist = Artist(name=body.name, source="user")
    db.add(artist)
    await db.commit()
    await db.refresh(artist)
    return artist


@router.delete("/artists/{artist_id}", status_code=204)
async def remove_artist(artist_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Artist).where(Artist.id == artist_id))
    artist = result.scalar_one_or_none()
    if not artist:
        raise HTTPException(status_code=404, detail="Artist not found")
    await db.delete(artist)
    await db.commit()


# --- Genres ---

@router.get("/genres", response_model=List[GenreOut])
async def list_genres(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Genre).order_by(Genre.name))
    return result.scalars().all()


@router.post("/genres", response_model=GenreOut, status_code=201)
async def add_genre(body: GenreCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Genre).where(Genre.name == body.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Genre already in repository")
    genre = Genre(name=body.name)
    db.add(genre)
    await db.commit()
    await db.refresh(genre)
    return genre


@router.delete("/genres/{genre_id}", status_code=204)
async def remove_genre(genre_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Genre).where(Genre.id == genre_id))
    genre = result.scalar_one_or_none()
    if not genre:
        raise HTTPException(status_code=404, detail="Genre not found")
    await db.delete(genre)
    await db.commit()


# --- Liked Songs ---

@router.get("/songs", response_model=List[SongOut])
async def list_songs(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Song).order_by(Song.liked_at.desc()))
    return result.scalars().all()


# --- Spotify import ---

@router.post("/import-spotify", status_code=200)
async def import_spotify_liked(request: Request, db: AsyncSession = Depends(get_db)):
    """Import liked songs from Spotify and populate the local repository."""
    from main import spotify_client
    access_token = await get_access_token(request)
    if not access_token or not spotify_client:
        raise HTTPException(status_code=401, detail="Spotify not connected")

    liked_items = await spotify_client.get_liked_songs(access_token, limit=100)

    new_artists = 0
    new_songs = 0

    for item in liked_items:
        track = item.get("track", {})
        if not track:
            continue

        title = track.get("name", "")
        artist_name = track.get("artists", [{}])[0].get("name", "")
        spotify_id = track.get("id", "")
        preview_url = track.get("preview_url")
        images = track.get("album", {}).get("images", [])
        album_art = images[0]["url"] if images else None

        # Add artist to repo if not exists
        if artist_name:
            existing = await db.execute(select(Artist).where(Artist.name == artist_name))
            if not existing.scalar_one_or_none():
                db.add(Artist(name=artist_name, source="spotify"))
                new_artists += 1

        # Add song to liked songs if not exists
        if title and artist_name:
            existing_song = await db.execute(
                select(Song).where(Song.title == title, Song.artist == artist_name)
            )
            if not existing_song.scalar_one_or_none():
                db.add(Song(
                    title=title,
                    artist=artist_name,
                    spotify_id=spotify_id,
                    preview_url=preview_url,
                    album_art=album_art,
                ))
                new_songs += 1

    await db.commit()
    return {"imported_artists": new_artists, "imported_songs": new_songs}
