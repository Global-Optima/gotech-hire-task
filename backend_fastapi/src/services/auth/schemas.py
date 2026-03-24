"""Auth Pydantic schemas."""
from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

from src.infrastructure.database.config import settings


class UserBase(BaseModel):
    """Base user schema."""
    username: str = Field(
        ..., 
        min_length=settings.MIN_USERNAME_LENGTH or 3,
        max_length=settings.MAX_USERNAME_LENGTH or 20
    )


class UserCreate(UserBase):
    """Schema for user registration."""
    password: str = Field(
        ...,
        min_length=settings.MIN_PASSWORD_LENGTH or 8
    )
    role: Optional[str] = Field(default="user")


class UserLogin(UserBase):
    """Schema for user login."""
    password: str = Field(...)


class UserResponse(UserBase):

    model_config = ConfigDict(from_attributes=True)
    
    id: int
    role: str
    created_at: Optional[str] = None
    
    @classmethod
    def model_validate(cls, obj):
        """Override to handle datetime serialization."""
        data = {
            "id": obj.id,
            "username": obj.username,
            "role": obj.role,
            "created_at": obj.created_at.isoformat() if obj.created_at else None,
        }
        return cls(**data)


class TokenPayload(BaseModel):
    """JWT token payload."""
    user_id: int
    username: str


class AuthResponse(BaseModel):
    """Response schema for authentication endpoints."""
    token: str
    user_id: int


class RefreshTokenRequest(BaseModel):
    """Schema for token refresh."""
    token: str


class ErrorResponse(BaseModel):
    """Error response schema."""
    error: str
