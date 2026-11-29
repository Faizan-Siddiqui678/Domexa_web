# Domexa Web - Next.js 16 + MongoDB (Mongoose) + Clerk

Front end for the same FastAPI backend (`backend_final`) the Flutter app uses.

## Setup
1. `npx create-next-app@latest domexa-web --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm`
   (keep the `next.config.ts` it generates)
2. `cd domexa-web && npm install @clerk/nextjs mongoose react-markdown remark-gfm`
3. Copy the files from this folder over the project (same paths). They replace `app/page.tsx`, `app/layout.tsx`, `app/globals.css`.
4. Copy `.env.local.example` to `.env.local` and fill it in:
   - Clerk keys: dashboard.clerk.com -> your application -> API keys
   - `MONGODB_URI`: local `mongodb://127.0.0.1:27017/domexa` or an Atlas connection string
   - `BACKEND_URL`: where FastAPI runs (default `http://127.0.0.1:8000`)
5. Start the backend: `uvicorn main:app --host 0.0.0.0 --port 8000`
6. `npm run dev` -> http://localhost:3000

## Architecture (MVVM)
- **Model**: `models/Project.ts` (Mongoose schema, validators, virtual, instance + static methods), `types/`, `lib/api.ts`
- **ViewModel**: `viewmodels/` (hooks: state, loading, errors, cancel, caching)
- **View**: `app/(app)/*` pages and `components/`
- **Server**: `proxy.ts` (Clerk, Next 16's replacement for middleware.ts), `app/api/backend/[...path]` (authenticated, allow-listed proxy to FastAPI), `app/api/projects` (MongoDB CRUD, scoped to the signed-in Clerk user)

## Verified
- `tsc --noEmit` clean and `next build` succeeds on Next 16.4.6 / Clerk 7 / Mongoose 9 (Cache Components enabled).
- Backend JSON shapes in `types/index.ts` were checked against live FastAPI responses.
- NOT tested here: live Clerk sign-in and a live MongoDB connection (no keys / database in my environment).
