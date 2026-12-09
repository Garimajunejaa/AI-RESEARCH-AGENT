"""Password hashing, JWT tokens, auth dependency, tiny in-memory throttle."""
from __future__ import annotations

import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .models import User

_bearer = HTTPBearer(auto_error=False)
ALGO = "HS256"


def password_ok_length(password: str) -> bool:
    return len(password.encode()) <= 72  # bcrypt limit


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def create_token(user_id: str) -> str:
    s = get_settings()
    now = datetime.now(timezone.utc)
    return jwt.encode({"sub": user_id, "iat": now, "exp": now + timedelta(days=s.token_days)}, s.secret_key, algorithm=ALGO)


def current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer), db: Session = Depends(get_db)
) -> User:
    if creds is None:
        raise HTTPException(401, "Please sign in to continue.")
    try:
        payload = jwt.decode(creds.credentials, get_settings().secret_key, algorithms=[ALGO])
    except jwt.PyJWTError:
        raise HTTPException(401, "Your session expired. Please sign in again.") from None
    user = db.get(User, payload.get("sub", ""))
    if user is None:
        raise HTTPException(401, "Account not found. Please sign in again.")
    return user


_buckets: dict[str, deque[float]] = defaultdict(deque)


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    return (fwd or (request.client.host if request.client else "?")).split(",")[0].strip()


def throttle(key: str, limit: int, window_s: int, message: str) -> None:
    now, q = time.time(), _buckets[key]
    while q and now - q[0] > window_s:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, message)
    q.append(now)
