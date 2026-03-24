"""Chat Pydantic schemas."""
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

from src.infrastructure.database.config import settings


class RoomBase(BaseModel):
    """Base room schema."""
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)


class RoomCreate(RoomBase):
    """Schema for creating a room."""
    pass


class RoomResponse(RoomBase):
    """Schema for room response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    created_at: Optional[str] = None
    
    @classmethod
    def model_validate(cls, obj):
        """Override to handle datetime serialization."""
        data = {
            "id": obj.id,
            "name": obj.name,
            "description": obj.description,
            "created_at": obj.created_at.isoformat() if obj.created_at else None,
        }
        return cls(**data)


class MessageBase(BaseModel):
    """Base message schema."""
    content: str = Field(..., min_length=1, max_length=settings.MAX_MESSAGE_LENGTH or 2000)


class MessageCreate(MessageBase):
    """Schema for creating a message."""
    room_id: int


class MessageResponse(MessageBase):
    """Schema for message response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    room_id: int
    user_id: int
    username: str
    sender_name: Optional[str] = None
    created_at: Optional[str] = None


class PaginationParams(BaseModel):
    """Pagination parameters."""
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=50, ge=1, le=100)


class PaginationMeta(BaseModel):
    """Pagination metadata."""
    page: int
    limit: int
    total: int
    total_pages: int


class PaginatedMessagesResponse(BaseModel):
    """Paginated messages response."""
    data: List[MessageResponse]
    meta: PaginationMeta


class JoinRoomRequest(BaseModel):
    """Schema for joining a room."""
    room_id: int


class LeaveRoomRequest(BaseModel):
    """Schema for leaving a room."""
    room_id: int


class SendMessageRequest(BaseModel):
    """Schema for sending a message via WebSocket."""
    room_id: int
    content: str = Field(..., min_length=1, max_length=settings.MAX_MESSAGE_LENGTH or 2000)
