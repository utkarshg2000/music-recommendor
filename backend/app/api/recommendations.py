from __future__ import annotations
from typing import List
from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.database import get_db
from app.db.models import Artist, Genre, Song
from app.schemas import RecommendedSong
from app.api.auth import get_access_token

router = APIRouter(tags=["recommendations"])


@router.get("/recommendations", response_model=List[RecommendedSong])
async def get_recommendations(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    from main import lastfm_client, spotify_client
    from app.services.recommender import get_recommendations as compute_recs

    # Load repository data
    artists_result = await db.execute(select(Artist))
    artist_names = [a.name for a in artists_result.scalars().all()]

    genres_result = await db.execute(select(Genre))
    genre_names = [g.name for g in genres_result.scalars().all()]

    liked_result = await db.execute(select(Song))
    liked_titles = {s.title.lower() for s in liked_result.scalars().all()}

    # If no artists in repo, return empty
    if not artist_names:
        return []

    access_token = await get_access_token(request)
    print(f"[recommendations] session_id={request.cookies.get('session_id', 'MISSING')} has_token={bool(access_token)}", flush=True)

    recommendations = await compute_recs(
        artists=artist_names,
        genres=genre_names,
        liked_titles=liked_titles,
        lastfm=lastfm_client,
        spotify_client=spotify_client if access_token else None,
        access_token=access_token,
        limit=10,
    )

    return recommendations
