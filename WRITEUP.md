# GoTech Chat — Comprehensive Engineering Evaluation & Refactoring Report

This document provides a detailed, in-depth breakdown of the identified flaws in the initial codebase and the strategic technical decisions made to bring the application to a production-ready, secure, performant, and user-friendly state. 

The refactoring effort goes beyond merely patching the explicitly stated issues; it introduces enterprise-grade patterns, prevents race conditions, and significantly improves the developer experience (DX) and user experience (UX).

---

## 1. Security

### 1.1 Cryptographically Broken Hashing & Seamless Legacy Migration
*   **Location:** `backend/src/auth/auth.service.ts`
*   **Problem:** The original implementation used MD5, which is highly susceptible to collision attacks and lightning-fast brute-force attempts via rainbow tables.
*   **Fix:** Replaced MD5 with `bcryptjs` (10 rounds). 
*   **Advanced Implementation:** To handle real-world production scenarios, I implemented a **Seamless Migration Strategy**. During login, the system detects if a user still has a legacy MD5 hash (length 32, no `$2` prefix). If the password matches the MD5 hash, the system authenticates the user and **automatically re-hashes** the password with Bcrypt in the background. This ensures immediate security upgrades without forcing a disruptive password reset campaign for existing users.

### 1.2 Hardcoded Sensitive Credentials
*   **Location:** `backend/src/auth/auth.service.ts` & `backend/src/chat/chat.gateway.ts`
*   **Problem:** The `JWT_SECRET` was hardcoded as `'supersecret'`, making the system trivial to compromise if the source code is exposed.
*   **Fix:** Fully externalized all sensitive configuration to environment variables (`.env`). The application now consumes these via `process.env` with fallback mechanisms for local development, ensuring secrets are never committed to version control.

### 1.3 Personal Identifiable Information (PII) Exposure
*   **Location:** `backend/src/auth/entities/user.entity.ts` & `backend/src/app.controller.ts`
*   **Problem:** The `GET /users` endpoint leaked the password hashes of all users to any authenticated caller. 
*   **Fix:** 
    1.  Applied `{ select: false }` to the password column in the TypeORM entity to prevent accidental inclusion in standard queries.
    2.  Deleted the insecure `/users` endpoint entirely.
    3.  Implemented a dedicated, secure `GET /auth/me` endpoint that returns only a safe, non-sensitive profile shape for the currently authenticated user.

### 1.4 WebSocket Impersonation Risk (Zero-Trust Architecture)
*   **Location:** `backend/src/chat/chat.gateway.ts` & `frontend/src/components/ChatPage.tsx`
*   **Problem:** The server blindly trusted `userId` and `senderName` provided by the client in the `sendMessage` payload. Any user could easily intercept the WebSocket frame and impersonate an admin or another user.
*   **Fix:** Implemented **Strict Handshake Verification**. The server now validates the JWT during the initial `OnGatewayConnection` event. The verified `userId` and `username` are stored securely in `client.data`. The `sendMessage` payload was stripped of `senderName` and `userId` entirely; the server now derives identity *exclusively* from its trusted internal socket state.

### 1.5 Cross-Site Scripting (XSS) via Unsafe Rendering
*   **Location:** `frontend/src/components/MessageItem.tsx`
*   **Problem:** The application used `dangerouslySetInnerHTML` for rendering message content, allowing malicious script execution via crafted chat messages.
*   **Fix:** Switched to standard React text rendering (`{message.content}`). This leverages React's built-in HTML entity escaping, neutralizing any script injection attempts while maintaining safe text formatting via CSS (`white-space: pre-wrap`).

### 1.6 Silent Authentication Failures (Expired Tokens)
*   **Location:** `frontend/src/contexts/AuthContext.tsx`
*   **Problem:** If the `/auth/me` request failed (e.g., due to an expired JWT), the error was silently caught (`.catch(() => {})`). The user remained in a "zombie" state—holding an invalid token in `localStorage` but unable to interact with the API.
*   **Fix:** Hardened the AuthContext. If the `/auth/me` endpoint returns a non-2xx response, the application now explicitly throws an error and triggers the `logout()` function, clearing stale credentials and redirecting the user to the login screen.

---

## 2. Architecture & Design

### 2.1 Feature-Based Modularization
*   **Location:** `backend/src/app.module.ts`
*   **Problem:** All controllers, providers, and entities were registered in a single flat module, violating the principle of encapsulation and making the codebase hard to scale.
*   **Fix:** Refactored the backend into distinct feature modules: `AuthModule` and `ChatModule`. This structure ensures clean dependency boundaries, making the application maintainable and testable.

### 2.2 Framework-Agnostic Controllers & Custom Decorators
*   **Location:** `backend/src/auth/current-user.decorator.ts` & Controllers
*   **Problem:** Controllers were tightly coupled to the underlying HTTP platform (Express) by using `@Req() req: Request` and manually casting custom interfaces (`RequestWithUser`).
*   **Fix:** Created a custom `@CurrentUser()` parameter decorator. This abstracts away the request object, making the controllers cleaner, strictly typed, and framework-agnostic (compatible with Fastify if needed).

### 2.3 Unenforced Data Contracts & Framework Pipes
*   **Location:** `backend/src/main.ts` & Controllers
*   **Problem:** DTOs existed but were ignored by the framework. Controllers used `any` types for request bodies and manually parsed strings to integers (`parseInt(roomId, 10)`).
*   **Fix:** 
    1.  Registered a global `ValidationPipe` with `whitelist: true` and `transform: true`.
    2.  Replaced all `any` occurrences with strictly typed DTOs (`CreateUserDto`, `SendMessageDto`).
    3.  Utilized NestJS's built-in `ParseIntPipe` in controllers to automatically validate and transform URL parameters, removing boilerplate parsing logic.

### 2.4 RESTful Compliance & Domain Logic Leakage
*   **Location:** `backend/src/chat/chat.service.ts`
*   **Problem:** When creating a room that already existed, the service returned the existing room with a 200/201 status. This violates REST idempotency principles for POST requests and creates confusing client-side behavior.
*   **Fix:** Moved business logic out of controllers and into services. The `createRoom` method now correctly throws a `ConflictException` (HTTP 409) if a room name collision occurs.

### 2.5 Prop Drilling & Global State Management
*   **Location:** `frontend/src/contexts/`
*   **Problem:** Critical state (tokens, sockets, API URLs) was passed down through 4-5 component levels unnecessarily.
*   **Fix:** Implemented a **Context-Provider pattern** (`AuthContext` and `SocketContext`). Components now consume state via custom hooks (`useAuth`, `useSocket`), significantly flattening the component tree and establishing a Single Source of Truth.

### 2.6 Component Over-Responsibility & State Refinement
*   **Location:** `frontend/src/components/ChatPage.tsx` & `MessageInput.tsx`
*   **Problem:** `ChatPage` was a massive component handling everything from room creation to socket listeners. Furthermore, it relied on a `useRef` (`selectedRoomRef`) to pass the current room ID to the message sending function.
*   **Fix:** Decomposed `ChatPage` into focused components (`RoomList`, `MessageList`, `MessageInput`, `CreateRoomForm`). Passed `roomId` directly as a prop to `MessageInput`, allowing the input component to own the responsibility of knowing *where* it is sending data, completely eliminating the need for the `selectedRoomRef` hack.

---

## 3. Performance & Reliability

### 3.1 The N+1 Query Problem
*   **Location:** `backend/src/chat/chat.service.ts`
*   **Problem:** Fetching message history triggered O(N) database queries to resolve usernames via a `for` loop.
*   **Fix:** Refactored the query to use TypeORM `relations: ['user']` (which executes a `LEFT JOIN`). This reduces the database load from O(N) to a single O(1) query.

### 3.2 Inefficient Offset-Based Pagination
*   **Location:** `backend/src/chat/chat.service.ts`
*   **Problem:** Using `offset/skip` for real-time data is prone to duplicates and skipped items as new messages arrive and shift the array indexes during a user session.
*   **Fix:** Implemented **Cursor-Based Pagination** using a `beforeId` cursor and the TypeORM `LessThan` operator. This ensures stable, predictable data loading regardless of concurrent real-time activity.

### 3.3 Missing Database Indexes
*   **Location:** `backend/src/chat/entities/message.entity.ts`
*   **Problem:** Foreign key columns (`room_id`, `user_id`) had no indexes, leading to full table scans during history lookups.
*   **Fix:** Added `@Index()` decorators to all critical foreign key columns to optimize query execution plans.

### 3.4 WebSocket Connection Instability
*   **Location:** `frontend/src/contexts/SocketContext.tsx`
*   **Problem:** The socket was recreated on every React render cycle, causing connection drops and memory leaks.
*   **Fix:** Wrapped the socket instance initialization inside a `useEffect` within a dedicated Provider. This ensures a single, stable, persistent connection for the entire session.

### 3.5 Race Conditions in Network Requests
*   **Location:** `frontend/src/components/ChatPage.tsx`
*   **Problem:** Rapidly clicking between different chat rooms triggered multiple concurrent `fetchMessages` requests. If a slower request resolved after a faster one, the UI would display messages from the wrong room (Race Condition).
*   **Fix:** Implemented an `AbortController`. Whenever a new room is selected, any pending HTTP request for the previous room's messages is immediately aborted (`abortControllerRef.current.abort()`), guaranteeing that the UI always reflects the currently selected state.

---

## 4. Code Quality & UX

### 4.1 UX: Auto-Scroll Implementation
*   **Location:** `frontend/src/components/ChatPage.tsx`
*   **Problem:** When entering a room or receiving a new message, the chat window did not scroll, forcing the user to manually scroll down to read the latest messages.
*   **Fix:** Implemented a `messagesEndRef` anchor at the bottom of the message list. Created a `scrollToBottom` function that triggers smoothly whenever the `messages` array updates, providing a standard, expected messenger UX.

### 4.2 Modernizing Legacy Paradigms
*   **Location:** `frontend/src/components/Header.tsx`
*   **Problem:** Use of outdated Class-based components with magic numbers (`status === 2`) in a modern functional React app.
*   **Fix:** Rewrote as a Functional Component using hooks and boolean logic, aligning with modern React 18 standards.

### 4.3 Resource Lifecycle Management
*   **Location:** `backend/src/main.ts` & `frontend` listeners.
*   **Fix:** 
    1.  Enabled `app.enableShutdownHooks()` on the backend for clean DB and socket terminations.
    2.  Implemented strict `useEffect` cleanup functions on the frontend using `socket.off()` to prevent memory leaks and duplicate message handlers.

### 4.4 Reliability via Automated Testing
*   **Location:** `backend/src/auth/auth.service.spec.ts`
*   **Fix:** Authored a comprehensive suite of unit tests for `AuthService` using Jest. Covered core flows: registration, login, migration from MD5, and error states for duplicate usernames.

### 4.5 Technical Debt Cleanup
-   Eliminated all production `console.log` statements, replacing them with NestJS `Logger`.
-   Replaced all `any` types with proper TypeScript interfaces/types.
-   Unified naming conventions: standardized on `camelCase` for properties (`roomId`, `userId`) while maintaining `snake_case` in the DB layer via `@Column({ name: 'room_id' })` for backward compatibility.
-   Switched React list keys from array indexes to stable, unique message/room IDs from the database.