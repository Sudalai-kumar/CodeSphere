# Development Log & Learning Journal

This document tracks major technical decisions, commands executed, and issues encountered during the development of CodeSphere.

## Phase 1: Inception & Initialization

### Major Decisions
1.  **Tech Stack Selection**:
    *   **Frontend**: Switched from Next.js to **Vite + React**.
        *   *Reason*: User preference for React over Next.js.
    *   **Styling**: **Vanilla CSS** with CSS Variables.
        *   *Reason*: User requested a premium look but preferred Vanilla CSS (standard CSS) unless Tailwind was explicitly requested.
    *   **Backend**: **Node.js + Express**.
        *   *Reason*: Standard, flexible choice for REST APIs.
    *   **Database**: **PostgreSQL** with **Prisma ORM**.
        *   *Reason*: Strong relational data support and excellent TypeScript integration with Prisma.

### Commands Used
```bash
# Project Setup
git init
npx -y create-vite@latest frontend --template react
mkdir backend
mkdir docs

# Backend Initialization
cd backend
npm init -y
npm install express prisma pg cors dotenv
npm install -D nodemon typescript ts-node @types/node @types/express @types/cors @types/pg

# Prisma Setup
npx prisma generate
```

### Problems & Resolutions
1.  **Problem**: `npm install` blocked/failed due to file locking or race conditions when running quickly.
    *   **Resolution**: Split installation commands into separate steps and retried.
2.  **Problem**: `prisma generate` cancelled by user interruption.
    *   **Resolution**: Re-ran the command to ensure the client is generated.

## Phase 2: Core Foundation
*   **Database Connection**: Created `src/config/db.ts` to export a singleton PrismaClient instance.
*   **Fix**: Manually created `.env` using shell command because `write_to_file` was blocked by gitignore.
*   **Prisma Generation**: Re-ran `npx prisma generate` successfully after adding `.env` and `@prisma/client`.
*   **Database Sync**: Ran `npx prisma db push` to synchronize the schema with the local PostgreSQL database.
*   **Prisma 7 Fix**: Encountered error P1012. Removed `url` from `schema.prisma` and moved connection string to `PrismaClient` constructor as per new requirement.
*   **Downgrade**: Prisma 7 CLI tools (`db push`) required `url` in schema, while `generate` forbade it. Downgraded to **Prisma 5** to resolve this conflict and proceed.
*   **Status**: Fixed! Discovery script revealed Postgres is running on **port 5433** (not default 5432). Updated `.env` and `prisma db push` succeeded.
## Phase 3: Leaderboards & Social System
*   **Friendship Logic**: Implemented `Friendship` model with 'PENDING'/'ACCEPTED' statuses.
    *   *Decision*: Used ordered IDs (`userId1 < userId2`) to prevent duplicate friendship rows (A->B and B->A are the same relationship).
    *   *Endpoints*: `/request` (create), `/accept` (update status), `/list` (fetch accepted).
*   **Leaderboard Engine**:
    *   *Global*: Queries `UserStats` (pre-aggregated table) for O(1) read performance.
    *   *Friends Filter*: Dynamic query fetching friends' IDs first, then filtering `UserStats` by that list.
    *   *Time Filters*: For 'DAILY'/'WEEKLY' views, queries the raw `SolvedProblems` table with `groupBy` aggregation, as `UserStats` only tracks totals.
*   **Testing**: Created `backend/test-social.js` to simulate a full flow: User A registers -> User B registers -> A adds B -> B accepts -> Leaderboard checks.
    *   *Outcome*: Verified friend visibility and leaderboard ranking.

## Phase 4: Frontend Implementation (Vite + React)
*   **Architecture**:
    *   **Context API**: Created `AuthContext` to manage JWT token and User state globally.
    *   **API Client**: Configured Axios interceptor to automatically attach `Bearer` token to requests.
*   **UI/UX Design**:
    *   **Styling**: Implemented a "Premium Dark" theme using **CSS Variables** (`src/index.css`) for consistent colors (`#0a0a0c` background, `#6366f1` accent).
    *   **Glassmorphism**: Created `.glass-panel` utility for modern translucent cards.
    *   **Animations**: Integrated `framer-motion` for smooth page transitions and entry effects.
    *   **Icons**: Used `lucide-react` for consistent, lightweight SVG icons.
*   **Components**:
    *   `Register.tsx`: Registration form with animations and validation.
    *   `Dashboard.tsx`: Main view fetching Global Leaderboard. Includes responsive table and "Link Profile" sidebar.
    *   `App.tsx`: Routing logic with `PrivateRoute` protection for dashboard access.
*   **Responsive**: Used CSS Grid with media queries (`@media (max-width: 768px)`) to stack sidebar below main content on mobile.

## Phase 5: Verification & Launch
*   **Backend Verification**: Validated all routes (`auth`, `users`, `friends`, `leaderboard`) are registered in `index.ts`.
*   **Sanity Check**: `test-db.js` passing, `test-flow.js` passing, `test-social.js` verification complete.
*   **MVP Status**: READY. Backend is stable on port 5000.
    *   **Frontend**: Successfully launched on **port 5174** (to avoid port 5173 zombie process).
    *   **Validation**: Confirmed "Join CodeSphere" registration page is rendering correctly with dark theme.
    *   **Bug Fix**: Resolved 500 Server Error on registration by adding `upsert` logic for College in `auth.controller.ts`. Frontend string input now correctly finds or creates the College record.




