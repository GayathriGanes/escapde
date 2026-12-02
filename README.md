# Escapde Travels

Monorepo for the Escapde Travels web platform, containing the public website, independent Admin Portal, and PostgreSQL/Prisma backend API.

## Project Structure

- **Root (`src/`)** – Public Website built with Next.js 16, React 19, Tailwind CSS v4, and Payload CMS config.
- **`apps/admin`** – Independent Admin Portal built with React 19, Vite, TypeScript, Tailwind CSS v4, React Router, and Lucide icons (runs on `http://localhost:5173`).
- **`apps/api`** – Express + TypeScript backend API backed by PostgreSQL 16 and Prisma (`http://localhost:5000`).

## Prerequisites

- Node.js `>= 24.22.1`
- pnpm `>= 9` (`10.x` recommended)
- PostgreSQL `16` running locally with a database named `escapde_travels`

## Setup Instructions

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy the example templates and update values for your environment:

```bash
cp .env.example .env.local
cp apps/api/.env.example apps/api/.env
cp apps/admin/.env.example apps/admin/.env.local
```

Set `DATABASE_URL` in `apps/api/.env` to match your local PostgreSQL instance.

### 3. Apply database migrations & generate Prisma Client

```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api run prisma:generate
```

### 4. Provision the Super Admin account

```bash
pnpm --filter api run setup:admin
```

### 5. Run the applications locally

Start each workspace service in its own terminal (or via a process manager):

```bash
# Terminal 1 – Backend API (port 5000)
pnpm --filter api run dev

# Terminal 2 – Admin Portal (port 5173)
pnpm --filter admin run dev

# Terminal 3 – Public Website (port 3000)
pnpm run dev
```

## Key Features Implemented

- **Destinations Management (`apps/admin` & `apps/api`):**
  - **All Destinations** and **Home Page Destinations** synchronized tabs.
  - Flexible Destination Page Builder with unlimited reorderable sections, layouts (`grid`, `cards`, `list`, `editorial`, `timeline`), repeatable items, and media selection/upload.
  - Section-level and individual field-level **Show on Website / Hide on Website** controls persisted in PostgreSQL.
  - Drag-and-drop homepage curation, visibility toggles, and configurable homepage display limits synced live to the Next.js public website.
  - Package linking/unlinking, bulk archiving, relationship-protected deletion, and `ActivityLog` audit trails.
