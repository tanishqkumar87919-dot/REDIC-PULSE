# REDIC PULSE

**Stay Informed. Stay Ahead.**  
Indian news and business intelligence platform built with Next.js (App Router), TypeScript, React, Tailwind CSS, and Supabase (PostgreSQL, Auth, Storage), alongside the preserved 141-frame smooth-scroll spatial showcase.

## Phase 01 Foundation
See [ARCHITECTURE.md](./ARCHITECTURE.md) for the complete module map, environment variable rules, Supabase integration boundaries, and API error-handling architecture.

## Setup & Scripts
1. Copy `.env.example` to `.env.local` and configure your Supabase project values when ready:
   ```bash
   cp .env.example .env.local
   ```
2. Run typecheck and Next.js development server:
   ```bash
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
