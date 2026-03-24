# Chat API (FastAPI)

FastAPI backend for chat application with Socket.IO support.

## Features

- **Authentication**: JWT-based auth with bcrypt password hashing
- **Chat**: Rooms and messages with pagination
- **WebSocket**: Real-time messaging via Socket.IO
- **Database**: PostgreSQL with SQLAlchemy 2.0 async ORM
- **Migrations**: Alembic for database migrations
- **Server**: Granian ASGI server

## Architecture Principles

1. **Service Layer**: Business logic isolated in services
2. **Clean API**: Routes only delegate to services
3. **Pydantic Schemas**: Request/response validation AND serialization
4. **SQLAlchemy Models**: Database models only (no serialization methods)
5. **Dependency Injection**: FastAPI dependencies for auth, DB

## Project Structure

```
src/
├── api/                    # API routes (clean - only call services)
│   ├── auth/router.py      # POST /register, /login, /refresh
│   ├── chat/router.py      # GET/POST /rooms, GET /messages
│   └── user/router.py      # GET /users (protected)
├── infrastructure/         # Infrastructure layer
│   └── database/
│       ├── config.py       # Settings (from original project)
│       └── database.py     # SQLAlchemy engine + session
├── services/               # Business logic
│   ├── auth/
│   │   ├── models.py       # User (SQLAlchemy only)
│   │   ├── schemas.py      # Pydantic (validation + serialization)
│   │   ├── service.py      # AuthService
│   │   └── security_service/
│   │       ├── password.py # bcrypt
│   │       └── token.py    # JWT
│   ├── chat/
│   │   ├── models.py       # Room, Message (SQLAlchemy only)
│   │   ├── schemas.py      # Pydantic schemas
│   │   └── service.py      # ChatService
│   └── user/
│       └── service.py      # UserService
└── websocket/
    └── manager.py          # Socket.IO manager

migrations/                 # Alembic migrations
```

## Serialization via Pydantic

```python
# ❌ Не используем to_dict() в моделях
user.to_dict()  

# ✅ Используем Pydantic model_validate
UserResponse.model_validate(user)
```

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Set up environment variables in `.env`:
```env
DB_NAME=chatdb
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
SECRET_KEY=your-secret-key
```

3. Run migrations:
```bash
alembic -c migrations.ini upgrade head
```

4. Start server:
```bash
python main.py
# or
granian --interface asgi main:app --host 0.0.0.0 --port 3000
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user  
- `POST /api/auth/refresh` - Refresh token

### Chat
- `GET /api/chat/rooms` - Get all rooms
- `POST /api/chat/rooms` - Create room (auth required)
- `GET /api/chat/rooms/{room_id}/messages` - Get messages with pagination

### Users
- `GET /api/users` - Get all users (auth required)

## WebSocket Events

### Client -> Server
- `joinRoom` - Join a room
- `leaveRoom` - Leave a room
- `sendMessage` - Send message

### Server -> Client
- `newMessage` - New message in room
