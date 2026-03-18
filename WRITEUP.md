# GoTech Chat — Engineering Evaluation Fixes

This document outlines the identified issues and the subsequent refactoring performed to align the codebase with production-grade standards.

## 1. Security

### 1.1 Insecure Password Hashing (MD5 to Bcryptjs)
**Location:** `backend/src/auth/auth.service.ts`
**Problem:** Passwords were hashed using MD5, which is vulnerable to collision attacks and rapid brute-forcing.
**Fix:** Implemented `bcryptjs` with 10 salt rounds. 
*Note: I specifically chose `bcryptjs` over the native `bcrypt` library to ensure cross-platform stability and avoid binary compilation issues within the Docker environment.*

### 1.2 Hardcoded Sensitive Configuration
**Location:** `backend/src/auth/auth.service.ts` & `backend/src/chat/chat.gateway.ts`
**Problem:** The `JWT_SECRET` was hardcoded as a string literal.
**Fix:** Moved all sensitive values to environment variables (`.env`). The backend now uses a default fallback only for development, and the frontend uses Vite’s `import.meta.env` for API URLs.

### 1.3 Exposure of Sensitive User Data
**Location:** `backend/src/auth/entities/user.entity.ts`
**Problem:** The `/users` endpoint exposed password hashes to all authenticated users.
**Fix:** 
1. Replaced the global user list with a secure `GET /auth/me` endpoint.
2. Added `{ select: false }` to the password column in TypeORM, ensuring hashes are never sent in JSON responses by default.

### 1.4 Unverified WebSocket Identity
**Location:** `backend/src/chat/chat.gateway.ts`
**Problem:** The server trusted the `userId` provided by the client in WebSocket payloads.
**Fix:** Implemented an authentication middleware for the WebSocket handshake. The server now verifies the JWT and attaches the verified `userId` to the socket instance (`client.data.userId`), ignoring any identity claims from the client-side payload.

### 1.5 Cross-Site Scripting (XSS)
**Location:** `frontend/src/components/MessageItem.tsx`
**Problem:** Message content was rendered using `dangerouslySetInnerHTML`.
**Fix:** Switched to standard React text node rendering `{message.content}`, which automatically escapes HTML and prevents script injection.

---

## 2. Architecture & Design

### 2.1 Lack of Modular Structure
**Location:** `backend/src/app.module.ts`
**Problem:** The entire backend was a single flat module.
**Fix:** Refactored into three distinct feature modules: `AuthModule`, `ChatModule`, and `UsersModule`. This follows NestJS best practices for encapsulation and scalability.

### 2.2 Domain Logic in Controllers
**Location:** `backend/src/auth/auth.controller.ts`
**Problem:** Validation logic (e.g., username length) was handled in the controller.
**Fix:** Moved all business logic to the Service layer. Controllers now act as thin entry points, delegating logic to specialized services.

### 2.3 Unenforced DTOs
**Location:** `backend/src/main.ts` & Controllers
**Problem:** DTOs were defined but not enforced, using `any` types for request bodies.
**Fix:** Enabled a global `ValidationPipe` with `whitelist: true`. Replaced `any` with strictly typed DTOs (`CreateUserDto`, `SendMessageDto`), ensuring all incoming data is validated before reaching the service.

### 2.4 State Management & Prop Drilling
**Location:** `frontend/src/contexts/`
**Problem:** State (tokens, socket, API URL) was passed through 4-5 levels of components.
**Fix:** Implemented **Context API** (`AuthContext` and `SocketContext`). Components now consume global state via hooks (`useAuth`, `useSocket`), significantly simplifying the component tree.

---

## 3. Performance

### 3.1 N+1 Query Problem
**Location:** `backend/src/chat/chat.service.ts`
**Problem:** Fetching message history triggered a separate database query for every single message to retrieve the sender's username.
**Fix:** Optimized the query using TypeORM `relations: ['user']`. This performs a single SQL `LEFT JOIN`, reducing database load from O(N) to O(1).

### 3.2 Missing Database Indexes
**Location:** `backend/src/chat/entities/message.entity.ts`
**Problem:** Foreign key columns (`room_id`, `user_id`) were not indexed.
**Fix:** Added `@Index()` decorators to critical columns to ensure fast lookups as the chat history grows.

### 3.3 Redundant WebSocket Re-fetching
**Location:** `frontend/src/components/ChatPage.tsx`
**Problem:** The app re-fetched the entire message history from the REST API on every new message event.
**Fix:** Updated the socket listener to append new messages to the state locally: `setMessages(prev => [...prev, message])`.

### 3.4 Socket Stabilization
**Location:** `frontend/src/contexts/SocketContext.tsx`
**Problem:** The WebSocket connection was recreated on every render cycle.
**Fix:** Wrapped the socket instance in a `useRef` and managed its lifecycle within a dedicated Context Provider, ensuring a single, stable connection per session.

---

## 4. Code Quality

### 4.1 Transition from Class to Functional Components
**Location:** `frontend/src/components/Header.tsx`
**Problem:** The `Header` was an outdated Class Component.
**Fix:** Rewrote it as a Functional Component using hooks, aligning it with the rest of the React 18 codebase.

### 4.2 Graceful Shutdown
**Location:** `backend/src/main.ts`
**Fix:** Enabled `app.enableShutdownHooks()` to ensure the database and socket connections close cleanly when the Docker container stops.

### 4.3 Automated Testing
**Location:** `backend/src/auth/auth.service.spec.ts`
**Fix:** Added Unit tests for `AuthService` using Jest. Covered core functionality including user registration, duplicate username handling, and password hashing verification.

### 4.4 General Cleanup
- Removed all `console.log` statements in production paths.
- Replaced all `any` types with proper TypeScript interfaces.
- Unified naming conventions (switched to `camelCase` for entity properties while maintaining `snake_case` in the database).
- Added proper `useEffect` cleanup functions for all socket listeners.
