"""User API routes."""
from typing import Annotated, List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.infrastructure.database.database import get_db
from src.services.auth.dependencies import get_current_user
from src.services.auth.schemas import TokenPayload
from src.services.user.service import UserService

router = APIRouter(prefix="/users", tags=["users"])

# Dependency
async def get_user_service() -> UserService:
    return UserService()


@router.get("", response_model=List[dict])
async def get_users(
    db: Annotated[AsyncSession, Depends(get_db)],
    user_service: Annotated[UserService, Depends(get_user_service)],
    current_user: Annotated[TokenPayload, Depends(get_current_user)]
):
    """Get all users without passwords (requires authentication)."""
    return await user_service.get_all_users(db)


@router.get("/me")
async def get_current_user_info(
    db: Annotated[AsyncSession, Depends(get_db)],
    user_service: Annotated[UserService, Depends(get_user_service)],
    current_user: Annotated[TokenPayload, Depends(get_current_user)]
):
    """Get current user info."""
    return await user_service.get_user_by_id(db, current_user.user_id)
