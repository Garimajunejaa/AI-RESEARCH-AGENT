from __future__ import annotations

import json
import re

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Research, User, utc
from ..schemas import AuthOut, LoginIn, PasswordChange, Prefs, ProfileUpdate, SignupIn, UserOut
from ..security import client_ip, create_token, current_user, hash_password, password_ok_length, throttle, verify_password

router = APIRouter(prefix="/api", tags=["auth"])
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
AVATAR = re.compile(r"^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$")


def to_out(u: User) -> UserOut:
    try:
        prefs = Prefs.model_validate(json.loads(u.prefs))
    except Exception:  # noqa: BLE001 - corrupt prefs: use defaults
        prefs = Prefs()
    return UserOut(id=u.id, email=u.email, name=u.name, avatar=u.avatar, prefs=prefs, created_at=utc(u.created_at))


def _email(raw: str) -> str:
    email = raw.strip().lower()
    if not EMAIL.match(email):
        raise HTTPException(422, "Enter a valid email address.")
    return email


@router.post("/auth/signup", response_model=AuthOut, status_code=201)
def signup(body: SignupIn, request: Request, db: Session = Depends(get_db)) -> AuthOut:
    throttle(f"auth:{client_ip(request)}", 20, 600, "Too many attempts. Please wait a few minutes.")
    email = _email(body.email)
    if not password_ok_length(body.password):
        raise HTTPException(422, "Password is too long (max 72 bytes).")
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "An account with this email already exists. Try signing in.")
    user = User(email=email, name=body.name.strip(), password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    return AuthOut(token=create_token(user.id), user=to_out(user))


@router.post("/auth/login", response_model=AuthOut)
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)) -> AuthOut:
    throttle(f"auth:{client_ip(request)}", 20, 600, "Too many attempts. Please wait a few minutes.")
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password.")
    return AuthOut(token=create_token(user.id), user=to_out(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)) -> UserOut:
    return to_out(user)


@router.patch("/me", response_model=UserOut)
def update_me(body: ProfileUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)) -> UserOut:
    if body.name is not None:
        name = body.name.strip()
        if not name:
            raise HTTPException(422, "Display name cannot be empty.")
        user.name = name
    if body.remove_avatar:
        user.avatar = None
    elif body.avatar is not None:
        if not AVATAR.match(body.avatar):
            raise HTTPException(422, "Avatar must be a PNG, JPEG or WebP image.")
        user.avatar = body.avatar
    if body.prefs is not None:
        user.prefs = body.prefs.model_dump_json()
    db.add(user)
    db.commit()
    return to_out(user)


@router.post("/me/password", status_code=204)
def change_password(body: PasswordChange, user: User = Depends(current_user), db: Session = Depends(get_db)) -> Response:
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(400, "Current password is incorrect.")
    if not password_ok_length(body.new_password):
        raise HTTPException(422, "Password is too long (max 72 bytes).")
    user.password_hash = hash_password(body.new_password)
    db.add(user)
    db.commit()
    return Response(status_code=204)


@router.delete("/me", status_code=204)
def delete_me(user: User = Depends(current_user), db: Session = Depends(get_db)) -> Response:
    for row in db.scalars(select(Research).where(Research.user_id == user.id)):
        db.delete(row)
    db.delete(user)
    db.commit()
    return Response(status_code=204)
