from __future__ import annotations
import hashlib
import base64
import os
import json
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import RedirectResponse, JSONResponse
from app.schemas import AuthStatus

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory session store (keyed by session cookie value)
# In production, use Redis or a persistent store
_sessions: dict[str, dict] = {}


def _get_spotify_client(request: Request):
    from main import spotify_client
    return spotify_client


def _session_key(request: Request) -> str:
    return request.cookies.get("session_id", "")


def _get_session(request: Request) -> dict:
    key = _session_key(request)
    return _sessions.get(key, {})


def _set_session(response, key: str, data: dict):
    _sessions[key] = data


@router.get("/spotify/login")
async def spotify_login(request: Request):
    spotify = _get_spotify_client(request)
    if not spotify:
        raise HTTPException(status_code=503, detail="Spotify not configured")

    # Generate PKCE code verifier + challenge
    code_verifier = base64.urlsafe_b64encode(os.urandom(40)).decode("utf-8").rstrip("=")
    digest = hashlib.sha256(code_verifier.encode()).digest()
    code_challenge = base64.urlsafe_b64encode(digest).decode("utf-8").rstrip("=")
    state = base64.urlsafe_b64encode(os.urandom(16)).decode("utf-8").rstrip("=")

    session_id = base64.urlsafe_b64encode(os.urandom(24)).decode("utf-8").rstrip("=")
    _sessions[session_id] = {
        "code_verifier": code_verifier,
        "state": state,
    }

    auth_url = spotify.get_auth_url(code_challenge, state)
    response = RedirectResponse(url=auth_url)
    response.set_cookie("session_id", session_id, httponly=True, samesite="lax")
    return response


@router.get("/spotify/callback")
async def spotify_callback(request: Request, code: str = "", state: str = "", error: str = ""):
    if error:
        return RedirectResponse(url="http://127.0.0.1:5173?error=spotify_denied")

    session_id = request.cookies.get("session_id", "")
    session = _sessions.get(session_id, {})

    if not session or session.get("state") != state:
        raise HTTPException(status_code=400, detail="Invalid state parameter")

    spotify = _get_spotify_client(request)
    if not spotify:
        raise HTTPException(status_code=503, detail="Spotify not configured")

    try:
        tokens = await spotify.exchange_code(code, session["code_verifier"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Token exchange failed: {e}")

    print(f"[auth] token scopes granted: {tokens.get('scope', 'NONE')}", flush=True)
    user_info = await spotify.get_current_user(tokens["access_token"])

    # Store tokens in session
    _sessions[session_id] = {
        **_sessions.get(session_id, {}),
        "access_token": tokens["access_token"],
        "refresh_token": tokens.get("refresh_token", ""),
        "spotify_user": user_info.get("id", ""),
        "display_name": user_info.get("display_name", ""),
    }

    return RedirectResponse(url="http://127.0.0.1:5173?spotify=connected")


@router.get("/me", response_model=AuthStatus)
async def auth_me(request: Request):
    session = _get_session(request)
    if session.get("access_token"):
        return AuthStatus(
            connected=True,
            spotify_user=session.get("spotify_user"),
            display_name=session.get("display_name"),
        )
    return AuthStatus(connected=False)


@router.post("/logout")
async def logout(request: Request):
    session_id = _session_key(request)
    if session_id in _sessions:
        del _sessions[session_id]
    response = JSONResponse({"ok": True})
    response.delete_cookie("session_id")
    return response


async def get_access_token(request: Request) -> str | None:
    """Return the stored access token; refresh only when a 401 forces it."""
    session = _get_session(request)
    return session.get("access_token") or None


async def refresh_access_token(request: Request) -> str | None:
    """Force a token refresh and update the session."""
    session = _get_session(request)
    refresh_token = session.get("refresh_token")
    if not refresh_token:
        return session.get("access_token")

    from main import spotify_client
    if spotify_client is None:
        return session.get("access_token")

    try:
        tokens = await spotify_client.refresh_token(refresh_token)
        session_id = _session_key(request)
        if session_id in _sessions:
            _sessions[session_id]["access_token"] = tokens["access_token"]
            if tokens.get("refresh_token"):
                _sessions[session_id]["refresh_token"] = tokens["refresh_token"]
        return tokens["access_token"]
    except Exception:
        return session.get("access_token")
