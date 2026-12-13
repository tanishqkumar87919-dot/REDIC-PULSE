# REDIC PULSE

**Stay Informed. Stay Ahead.**  
Indian news and business intelligence platform built with Next.js (App Router), TypeScript, React, Tailwind CSS, and Supabase (PostgreSQL, Auth, Storage), alongside the preserved 141-frame smooth-scroll spatial showcase.

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, Next.js App Router boundaries, and API contracts.
- [DATABASE.md](./DATABASE.md) — Supabase PostgreSQL schema (20 domain tables), RLS security policies, Storage buckets, and migration guide.

## Setup & Scripts
1. Copy `.env.example` to `.env.local` and configure your Supabase project values when ready:
   ```bash
   cp .env.example .env.local
   ```
2. Validate SQL migrations & TypeScript types:
   ```bash
   npm run db:validate
   npm run typecheck
   npm run dev
   ```
3. Build for production (Vercel-ready):
   ```bash
   npm run build
   npm start
   ```
4. Launch the preserved standalone 141-frame spatial scroll showcase (`server.mjs`):
   ```bash
   npm run showcase
   ```
