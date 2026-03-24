from typing import Optional
from datetime import timedelta
from pydantic import BaseModel
import uuid


class BlacklistService(BaseModel):
    token: str
    user_id: Optional[uuid.UUID] = None
    token_type: str
    reason: Optional[str] = None


class TokenService(BaseModel):
    user_id: uuid.UUID
    username: str
    expires_delta: Optional[timedelta] = None


class SessionService(BaseModel):
    user_id: uuid.UUID
    access_token: str
    refresh_token: str
    device_name: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None