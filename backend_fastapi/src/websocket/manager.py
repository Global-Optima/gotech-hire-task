"""WebSocket manager for handling Socket.IO connections."""
from typing import Dict, Optional
import socketio

from src.infrastructure.database.config import settings
from src.infrastructure.database.database import async_session
from src.services.auth.security_service.token import decode_token
from src.services.chat.service import ChatService


class SocketIOManager:
    """Manager for Socket.IO connections."""
    
    def __init__(self):
        self.sio = socketio.AsyncServer(
            async_mode='asgi',
            cors_allowed_origins=[settings.FRONTEND_URL or "http://localhost:5173"],
        )
        self.rooms: Dict[str, set] = {}
        self.user_sessions: Dict[str, dict] = {}
        self._setup_handlers()
    
    def _setup_handlers(self):
        """Setup Socket.IO event handlers."""
        
        @self.sio.event
        async def connect(sid, environ, auth):
            """Handle client connection with authentication."""
            token = None
            
            if auth and isinstance(auth, dict):
                token = auth.get('token')
            
            if not token:
                headers = environ.get('HTTP_AUTHORIZATION', '')
                if headers.startswith('Bearer '):
                    token = headers[7:]
            
            if not token:
                raise socketio.exceptions.ConnectionRefusedError('Authentication required')
            
            payload = decode_token(token)
            if not payload:
                raise socketio.exceptions.ConnectionRefusedError('Invalid token')
            
            self.user_sessions[sid] = {
                'user_id': payload.get('user_id'),
                'username': payload.get('username')
            }
        
        @self.sio.event
        async def disconnect(sid):
            """Handle client disconnection."""
            for room_id, sids in self.rooms.items():
                sids.discard(sid)
            self.user_sessions.pop(sid, None)
        
        @self.sio.event
        async def joinRoom(sid, data):
            """Handle join room event."""
            user = self.user_sessions.get(sid)
            if not user:
                return {'error': 'Unauthorized'}
            
            room_id = data.get('room_id')
            if not room_id:
                return {'error': 'Room ID required'}
            
            room_key = f"{settings.ROOM_KEY_PREFIX or 'room_'}{room_id}"
            await self.sio.enter_room(sid, room_key)
            
            if room_key not in self.rooms:
                self.rooms[room_key] = set()
            self.rooms[room_key].add(sid)
            
            return {'success': True, 'room_id': room_id}
        
        @self.sio.event
        async def leaveRoom(sid, data):
            """Handle leave room event."""
            user = self.user_sessions.get(sid)
            if not user:
                return {'error': 'Unauthorized'}
            
            room_id = data.get('room_id')
            if not room_id:
                return {'error': 'Room ID required'}
            
            room_key = f"{settings.ROOM_KEY_PREFIX or 'room_'}{room_id}"
            await self.sio.leave_room(sid, room_key)
            self.rooms[room_key].discard(sid)
            
            return {'success': True, 'room_id': room_id}
        
        @self.sio.event
        async def sendMessage(sid, data):
            """Handle send message event."""
            user = self.user_sessions.get(sid)
            if not user:
                return {'error': 'Unauthorized'}
            
            room_id = data.get('room_id')
            content = data.get('content')
            
            if not room_id or not content:
                return {'error': 'Room ID and content required'}
            
            chat_service = ChatService()
            
            async with async_session() as db:
                room_exists = await chat_service.room_exists(db, room_id)
                if not room_exists:
                    return {'error': 'Room not found'}
                
                message = await chat_service.save_message(
                    db=db,
                    room_id=room_id,
                    user_id=user['user_id'],
                    content=content,
                    sender_name=user['username']
                )
                
                room_key = f"{settings.ROOM_KEY_PREFIX or 'room_'}{room_id}"
                await self.sio.emit('newMessage', {
                    'id': message.id,
                    'roomId': message.room_id,
                    'userId': message.user_id,
                    'content': message.content,
                    'username': user['username'],
                    'senderName': message.sender_name,
                    'createdAt': message.created_at.isoformat() if message.created_at else None
                }, room=room_key)
            
            return {'success': True}
    
    def get_asgi_app(self):
        """Get ASGI application for mounting."""
        return socketio.ASGIApp(
            self.sio,
            socketio_path='socket.io'
        )


# Singleton для WebSocket manager - это допустимо, так как это stateful соединение
ws_manager = SocketIOManager()
