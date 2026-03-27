# GoTech Chat Fix Summary

## Architecture & Design

### 1. Flat backend module structure

Problem:
The backend registered controllers, providers, and entities in a single top-level module. Authentication, room management, message handling, and websocket logic were all wired together in one place.

Solution:
The backend was split into feature modules:
- `backend/src/auth/auth.module.ts`
- `backend/src/chat/chat.module.ts`

`AppModule` now focuses on app-level configuration and imports those modules instead of directly hosting all feature code.

### 2. One service handled multiple domains

Problem:
The old `ChatService` handled room reads/writes, message history, message persistence, and user lookups. That mixed unrelated responsibilities and made the service hard to reason about.

Solution:
The old service was removed and split into:
- `backend/src/chat/rooms.service.ts`
- `backend/src/chat/messages.service.ts`

Room lifecycle and message lifecycle are now handled independently.

### 3. Controller contained business logic

Problem:
The old auth controller contained validation and business rules directly in request handlers, and the old chat controller manually parsed JWTs.

Solution:
Business logic was moved into `AuthService`, `RoomsService`, and `MessagesService`. Controllers now delegate to services and focus on request/response handling.

### 4. DTOs existed but were not enforced

Problem:
DTO classes were defined but controllers still used `body: any`, so invalid payloads were accepted.

Solution:
Validation is now enforced through:
- DTOs in `backend/src/auth/dto` and `backend/src/chat/dto`
- global `ValidationPipe` in `backend/src/main.ts`
- websocket validation via `ValidationPipe` in `backend/src/chat/chat.gateway.ts`

This makes request validation active for both REST and websocket payloads.

### 5. Oversized frontend chat component

Problem:
The chat screen handled too many responsibilities in one component: room list, room creation, connection status, message loading, message list rendering, and message composer logic.

Solution:
The UI was decomposed into smaller focused components:
- `frontend/src/components/Header.tsx`
- `frontend/src/components/CreateRoomForm.tsx`
- `frontend/src/components/MessageList.tsx`
- `frontend/src/components/MessageComposer.tsx`

`ChatPage.tsx` now coordinates state instead of rendering every concern inline.

### 6. Deep prop drilling

Problem:
Values like `token`, `socket`, and `apiUrl` were passed through intermediate components even when those components did not use them.

Solution:
A session context was introduced in:
- `frontend/src/context/SessionContext.tsx`

`App.tsx` now provides shared session data once, and child components read what they need without unnecessary prop chains.

## Security

### 1. Weak password hashing

Problem:
Passwords were hashed with MD5, which is not safe for password storage.

Solution:
Password hashing was replaced with salted `scrypt` in `backend/src/auth/auth.service.ts`. Password comparison now uses `timingSafeEqual`, and legacy MD5-hashed accounts are still accepted during login and transparently upgraded to the new hash format after a successful sign-in.

### 2. Hardcoded secret values

Problem:
The JWT secret was hardcoded in source code in more than one place.

Solution:
JWT secret usage was centralized in `AuthService` and now comes from `process.env.JWT_SECRET`. Docker Compose was updated to provide the value through environment variables.

### 3. Sensitive user data exposed

Problem:
The old `/users` endpoint returned user records and exposed password hashes to any authenticated caller.

Solution:
That endpoint was removed. A safe `/auth/me` endpoint was added in `backend/src/auth/auth.controller.ts`, and the `password` column is now marked with `select: false` in `backend/src/entities/user.entity.ts`.

### 4. Websocket trusted client-supplied identity

Problem:
The old websocket message handler accepted `userId` from the client and trusted it.

Solution:
Socket connections are now authenticated from the JWT during connection setup in `backend/src/chat/chat.gateway.ts`. Message writes use the authenticated socket user instead of any client-supplied user id.

### 5. Unsafe frontend message rendering

Problem:
Messages were rendered with `dangerouslySetInnerHTML`, allowing script injection.

Solution:
`frontend/src/components/MessageItem.tsx` now renders message content as normal text content, which prevents HTML/script execution.

## Performance

### 1. N+1 message history query

Problem:
Fetching message history loaded messages first, then looked up each message author one by one.

Solution:
`MessagesService` now loads messages with the user relation in a single query using TypeORM relations.

### 2. Missing indexes on foreign key columns

Problem:
Frequently filtered message columns had no database indexes.

Solution:
Indexes were added to `backend/src/entities/message.entity.ts`:
- `(roomId, createdAt)`
- `(userId)`

This improves the common room-history access path.

### 3. No message pagination

Problem:
The old room history endpoint returned every message in the room.

Solution:
Pagination was added through `MessagePageQueryDto` and `MessagesService.getMessages(...)`. The API now returns:
- `items`
- `page`
- `limit`
- `hasMore`

The frontend uses that response to load older messages incrementally, and older-page fetches now pass a stable `beforeId` cursor so newly-arrived realtime messages do not shift the next slice and cause duplicates or skips.

### 4. Re-fetching all messages on every realtime event

Problem:
Whenever a new websocket message arrived, the frontend threw away the current list and fetched all room messages again over REST.

Solution:
`ChatPage.tsx` now appends the incoming realtime message to local state and deduplicates by id instead of re-fetching the whole room.

### 5. Socket recreated on every render

Problem:
The socket client was created directly inside `App.tsx`, so a new connection could be created on every render.

Solution:
Socket creation is now handled in a `useEffect` in `frontend/src/App.tsx`, tied to the authenticated token lifecycle. The connection is reused and cleaned up correctly.

## Code Quality

### 1. Deprecated/weak crypto import left commented out

Problem:
The old auth service still contained commented dead code for an abandoned password hashing implementation.

Solution:
Dead commented crypto code was removed. The auth service now contains only the active password hashing and token logic.

### 2. `console.log` in production paths

Problem:
The original code logged connection and auth activity directly in request and websocket paths.

Solution:
Application-level `console.log` calls added by the rushed implementation were removed from the business paths.

### 3. Untyped `any`

Problem:
`any` was used across controllers, services, websocket payloads, and frontend state.

Solution:
Those call sites were replaced with explicit DTOs and typed interfaces. Shared frontend chat types now live in:
- `frontend/src/types/chat.ts`

### 4. Magic strings and numbers

Problem:
Hardcoded values like room channel names and connection status numbers were duplicated through the codebase.

Solution:
Shared constants were introduced in `backend/src/common/constants.ts`, and the old class-based status component was replaced with a simpler boolean-driven functional component.

### 5. Mixed React paradigms

Problem:
The frontend was mostly functional React but still included a class component for the header.

Solution:
The class component was removed and replaced with `frontend/src/components/Header.tsx`, keeping the frontend consistent with the rest of the codebase.

### 6. Mixed `snake_case` and `camelCase`

Problem:
The message entity mixed `room_id`, `user_id`, and `senderName` in the same class.

Solution:
Entity property names were normalized to `roomId` and `userId` while preserving database column names with `@Column({ name: ... })`.

### 7. Array indexes used as React keys

Problem:
The message list used array indexes as React keys, which is unstable for realtime lists.

Solution:
The message list now uses the message primary key (`message.id`) as the React key in `frontend/src/components/MessageList.tsx`.
