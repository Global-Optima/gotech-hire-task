"""User service."""
from typing import List, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from src.services.auth.models import User
from src.services.auth.schemas import UserResponse


class UserService:
    """Service for user operations."""
    
    async def get_all_users(self, db: AsyncSession) -> List[UserResponse]:
        """Get all users without passwords."""
        result = await db.execute(select(User).order_by(User.created_at))
        users = result.scalars().all()
        return [UserResponse.model_validate(user) for user in users]
    
    async def get_user_by_id(self, db: AsyncSession, user_id: int) -> Optional[UserResponse]:
        """Get user by ID without password."""
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user:
            return UserResponse.model_validate(user)
        return None
    
    async def get_user_by_username(self, db: AsyncSession, username: str) -> Optional[User]:
        """Get user by username (with password for auth)."""
        result = await db.execute(select(User).where(User.username == username))
        return result.scalar_one_or_none()
