"""Auth service."""
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from src.services.auth.models import User
from src.services.auth.schemas import UserCreate, UserLogin, AuthResponse, TokenPayload
from src.services.auth.security_service.password import hash_password, verify_password
from src.services.auth.security_service.token import create_access_token, decode_token
from src.infrastructure.database.config import settings


class AuthService:
    """Service for authentication operations."""
    
    async def register(self, db: AsyncSession, user_data: UserCreate) -> AuthResponse:
        """Register a new user."""
        # Check if user exists
        result = await db.execute(select(User).where(User.username == user_data.username))
        existing_user = result.scalar_one_or_none()
        if existing_user:
            raise ValueError("Username already exists")
        
        # Create user
        hashed_password = hash_password(user_data.password)
        user = User(
            username=user_data.username,
            password=hashed_password,
            role=user_data.role or settings.USER_ROLE_USER or "user"
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        
        # Generate token
        token = create_access_token(
            data={"user_id": user.id, "username": user.username}
        )
        
        return AuthResponse(token=token, user_id=user.id)
    
    async def login(self, db: AsyncSession, login_data: UserLogin) -> Optional[AuthResponse]:
        """Authenticate user and return token."""
        result = await db.execute(select(User).where(User.username == login_data.username))
        user = result.scalar_one_or_none()
        
        if not user or not verify_password(login_data.password, user.password):
            return None
        
        token = create_access_token(
            data={"user_id": user.id, "username": user.username}
        )
        
        return AuthResponse(token=token, user_id=user.id)
    
    async def refresh_token(self, db: AsyncSession, token: str) -> Optional[AuthResponse]:
        """Refresh access token."""
        payload = decode_token(token)
        if not payload:
            return None
        
        user_id = payload.get("user_id")
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        
        if not user:
            return None
        
        new_token = create_access_token(
            data={"user_id": user.id, "username": user.username}
        )
        
        return AuthResponse(token=new_token, user_id=user.id)
    
    def verify_token(self, token: str) -> Optional[TokenPayload]:
        """Verify JWT token and return payload."""
        payload = decode_token(token)
        if not payload:
            return None
        return TokenPayload(
            user_id=payload.get("user_id"),
            username=payload.get("username")
        )
