"""Chat API routes."""
from typing import Annotated, List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from src.infrastructure.database.database import get_db
from src.services.auth.dependencies import get_current_user
from src.services.auth.schemas import TokenPayload
from src.services.chat.schemas import (
    RoomCreate, RoomResponse, PaginationParams, PaginatedMessagesResponse
)
from src.services.chat.service import ChatService

router = APIRouter(prefix="/chat", tags=["chat"])

# Dependency
async def get_chat_service() -> ChatService:
    return ChatService()


@router.get("/rooms", response_model=List[RoomResponse])
async def get_rooms(
    db: Annotated[AsyncSession, Depends(get_db)],
    chat_service: Annotated[ChatService, Depends(get_chat_service)]
):
    """Get all chat rooms."""
    rooms = await chat_service.get_rooms(db)
    return [RoomResponse.model_validate(room) for room in rooms]


@router.post("/rooms", response_model=RoomResponse)
async def create_room(
    room_data: RoomCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    chat_service: Annotated[ChatService, Depends(get_chat_service)],
    current_user: Annotated[TokenPayload, Depends(get_current_user)]
):
    """Create a new chat room (requires authentication)."""
    room = await chat_service.create_room(db, room_data)
    return RoomResponse.model_validate(room)


@router.get("/rooms/{room_id}/messages", response_model=PaginatedMessagesResponse)
async def get_messages(
    room_id: int,
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    db: Annotated[AsyncSession, Depends(get_db)],
    chat_service: Annotated[ChatService, Depends(get_chat_service)]
):
    """Get messages for a room with pagination."""
    pagination = PaginationParams(page=page, limit=limit)
    return await chat_service.get_messages(db, room_id, pagination)
