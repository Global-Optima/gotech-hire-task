"""Chat service."""
from typing import List

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import joinedload

from src.services.chat.models import Room, Message
from src.services.chat.schemas import (
    RoomCreate, PaginationParams, PaginatedMessagesResponse, 
    PaginationMeta, MessageResponse
)


class ChatService:
    """Service for chat operations."""
    
    async def get_rooms(self, db: AsyncSession) -> List[Room]:
        """Get all rooms."""
        result = await db.execute(select(Room).order_by(Room.created_at))
        return list(result.scalars().all())
    
    async def create_room(self, db: AsyncSession, room_data: RoomCreate) -> Room:
        """Create a new room or return existing one with same name."""
        result = await db.execute(select(Room).where(Room.name == room_data.name))
        existing = result.scalar_one_or_none()
        if existing:
            return existing
        
        room = Room(
            name=room_data.name,
            description=room_data.description
        )
        db.add(room)
        await db.commit()
        await db.refresh(room)
        return room
    
    async def get_messages(
        self, 
        db: AsyncSession, 
        room_id: int, 
        pagination: PaginationParams
    ) -> PaginatedMessagesResponse:
        """Get messages for a room with pagination."""
        skip = (pagination.page - 1) * pagination.limit
        
        count_result = await db.execute(
            select(func.count()).where(Message.room_id == room_id)
        )
        total = count_result.scalar() or 0
        
        result = await db.execute(
            select(Message)
            .options(joinedload(Message.user))
            .where(Message.room_id == room_id)
            .order_by(Message.created_at)
            .offset(skip)
            .limit(pagination.limit)
        )
        messages = result.scalars().all()
        
        # Pydantic serialization
        data: List[MessageResponse] = []
        for msg in messages:
            data.append(MessageResponse(
                id=msg.id,
                room_id=msg.room_id,
                user_id=msg.user_id,
                content=msg.content,
                username=msg.user.username if msg.user else msg.sender_name or "unknown",
                sender_name=msg.sender_name,
                created_at=msg.created_at.isoformat() if msg.created_at else None
            ))
        
        total_pages = (total + pagination.limit - 1) // pagination.limit if pagination.limit > 0 else 1
        
        return PaginatedMessagesResponse(
            data=data,
            meta=PaginationMeta(
                page=pagination.page,
                limit=pagination.limit,
                total=total,
                total_pages=total_pages
            )
        )
    
    async def save_message(
        self, 
        db: AsyncSession, 
        room_id: int, 
        user_id: int, 
        content: str,
        sender_name: str
    ) -> Message:
        """Save a new message."""
        message = Message(
            room_id=room_id,
            user_id=user_id,
            content=content,
            sender_name=sender_name
        )
        db.add(message)
        await db.commit()
        await db.refresh(message)
        return message
    
    async def delete_message(self, db: AsyncSession, message_id: int, user_id: int) -> bool:
        """Delete a message if user is the owner."""
        result = await db.execute(
            select(Message).where(Message.id == message_id)
        )
        msg = result.scalar_one_or_none()
        
        if not msg or msg.user_id != user_id:
            return False
        
        await db.delete(msg)
        await db.commit()
        return True
    
    async def room_exists(self, db: AsyncSession, room_id: int) -> bool:
        """Check if room exists."""
        result = await db.execute(
            select(Room).where(Room.id == room_id)
        )
        return result.scalar_one_or_none() is not None
