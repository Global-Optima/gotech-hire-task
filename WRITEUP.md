# GoTech Chat Fix Write-Up

## What I Found

### Architecture and design
- `backend/src/app.module.ts` registered every controller/provider/entity in one flat module.
- `backend/src/chat.service.ts` mixed room, message, and user concerns.
- `backend/src/app.controller.ts` contained validation and auth flow logic that belonged in services.
- `backend/src/dto/*.ts` existed but `backend/src/main.ts` never enabled Nest validation, and controllers used `body: any`.
- `frontend/src/components/ChatPage.tsx` handled socket lifecycle, room creation, room selection, message loading, message sending, layout, and form state in one place.
- `frontend/src/components/RoomList.tsx` and `frontend/src/components/MessageItem.tsx` received props they did not use.

### Security
- `backend/src/auth.service.ts` used MD5 for password hashing.
- `backend/src/auth.service.ts` and `backend/src/chat.controller.ts` hardcoded the JWT secret.
- `backend/src/app.controller.ts` exposed `GET /users` with password hashes.
- `backend/src/chat.gateway.ts` trusted `userId` and `senderName` from the client payload.
- `frontend/src/components/MessageItem.tsx` rendered message content with `dangerouslySetInnerHTML`.

### Performance
- `backend/src/chat.service.ts` fetched messages and then looked up each author separately.
- `backend/src/entities/message.entity.ts` had no indexes on the room/user foreign keys.
- `backend/src/chat.controller.ts` returned all room messages with no pagination.
- `frontend/src/components/ChatPage.tsx` re-fetched full message history on every `newMessage` event.
- `frontend/src/App.tsx` recreated the Socket.IO client on every render.

### Code quality
- `backend/src/auth.service.ts` left a commented weak/obsolete hashing path in place.
- `backend/src/auth.service.ts`, `backend/src/chat.gateway.ts`, and `backend/src/main.ts` had production `console.log` calls.
- `any` appeared in controllers, services, and socket handlers.
- Magic strings and numbers were duplicated for JWT expiry, room socket names, page size, connection status, and API URLs.
- `frontend/src/class-components/Header.class.tsx` used a class component in an otherwise functional React app.
- `backend/src/entities/message.entity.ts` mixed `snake_case` and `camelCase`.
- `frontend/src/components/ChatPage.tsx` used array indexes as React keys.

## What I Changed

### Backend
- Split the backend into `auth`, `chat`, `users`, and `common` modules.
- Added DTO-backed validation with a global `ValidationPipe`.
- Replaced new-password hashing with salted `scrypt`, while keeping one-time legacy MD5 migration support for existing rows.
- Moved JWT secret usage to environment-backed config and added compose/env wiring.
- Replaced `GET /users` with authenticated `GET /users/me` that returns a safe profile shape.
- Added a reusable HTTP auth guard and Socket.IO connection auth.
- Removed client control over message `userId`/`senderName`; the server now derives the sender from the verified token.
- Normalized message/entity naming to camelCase properties with explicit `room_id` / `user_id` column mappings.
- Added message relations plus indexes and replaced the N+1 lookup with a joined query.
- Added paginated message history with `limit` and `beforeId`.

### Frontend
- Centralized API and socket URLs in `frontend/src/config.ts`.
- Reworked `App.tsx` so the socket is created once per authenticated session and disconnected on logout.
- Split chat UI into `RoomSidebar`, `Header`, `ChatRoomPanel`, and `MessageComposer`.
- Stopped passing unused props through room/message components.
- Switched realtime updates to append the incoming message instead of refetching all history.
- Added “load older messages” pagination support.
- Replaced unsafe HTML rendering with normal React text rendering.
- Replaced the class-based header with a functional component.
- Switched React message keys from array indexes to stable message IDs.

## Verification
- `cd backend && npm run build`
- `cd frontend && npm run build`

## Remaining delivery gap
- I could not create a GitHub fork or PR from this environment because `gh` is not installed and there is no authenticated GitHub workflow configured in the workspace.
