from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel


# Artist schemas
class ArtistCreate(BaseModel):
    name: str


class ArtistOut(BaseModel):
    id: int
    name: str
    source: str
    created_at: datetime

    model_config = {"from_attributes": True}


# Genre schemas
class GenreCreate(BaseModel):
    name: str


class GenreOut(BaseModel):
    id: int
    name: str
    created_at: datetime

    model_config = {"from_attributes": True}


# Song schemas
class SongOut(BaseModel):
    id: int
    title: str
    artist: str
    genre: Optional[str]
    lastfm_url: Optional[str]
    spotify_id: Optional[str]
    preview_url: Optional[str]
    album_art: Optional[str]
    liked_at: datetime

    model_config = {"from_attributes": True}


# Recommendation schema (not stored in DB initially)
class RecommendedSong(BaseModel):
    title: str
    artist: str
    genre: Optional[str] = None
    lastfm_url: Optional[str] = None
    spotify_id: Optional[str] = None
    preview_url: Optional[str] = None
    album_art: Optional[str] = None


# Like request
class LikeRequest(BaseModel):
    title: str
    artist: str
    genre: Optional[str] = None
    lastfm_url: Optional[str] = None
    spotify_id: Optional[str] = None
    preview_url: Optional[str] = None
    album_art: Optional[str] = None


# Auth status
class AuthStatus(BaseModel):
    connected: bool
    spotify_user: Optional[str] = None
    display_name: Optional[str] = None
