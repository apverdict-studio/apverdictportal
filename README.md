# APVerdict.com (ప్రజాతీర్పు) — Independent Andhra Pradesh Election Results Portal

A modern, bilingual (**తెలుగు** + **English**), SEO-first Andhra Pradesh election results portal built with **Next.js 15 (App Router)**, **Vercel AI SDK** (Generative UI election analyst), **Tailwind CSS v4**, and a **Free Database Architecture** (Supabase Free PostgreSQL + zero-config local JSON store fallback).

## Key Features
- **Instant 1-Box Village & Constituency Search:** Search villages (Gram Panchayats / Sarpanch), Municipal Corporations (Mayor), MPTC/ZPTC, Assembly (175), and Lok Sabha (25) in Telugu or English.
- **Verdict AI Analyst (Vercel AI SDK):** Real-time streaming AI assistant (`useChat` + `streamText` + tool calls) that renders **interactive Generative UI election cards** inside the chat stream. Works immediately with zero API key via the built-in streaming fallback, and upgrades to **Gemini 2.5 Flash** when `GOOGLE_GENERATIVE_AI_API_KEY` is added.
- **Per-Village SEO & Dynamic WhatsApp OG Cards:** Every race gets its own crawlable URL (`/result/[slug]`) and dynamic 1200×630 OpenGraph preview card (`/api/og?slug=...`) plus an in-browser **1080×1080 HD PNG Share Card exporter**.
- **Interactive SVG Hemicycle Parliament Chart:** Party standings with **NDA (Kutami) alliance toggle**, vote share %, and swing vs previous election.
- **All 26 AP Districts Directory:** Filterable across North Andhra, Coastal Andhra, and Rayalaseema with district drill-down pages (`/districts/[slug]`).
- **Personal Portal Counting Room (`/admin`):** PIN-protected live data manager to publish new village Sarpanch / ward results or update counting rounds in seconds.

## Quick Start (Local — $0)
```bash
npm install
npm run dev
```
Open `http://localhost:3000` (default Counting Room PIN: `2026`).

## Connect Free Cloud DB (Supabase) & Free Gemini AI
1. Copy `.env.example` to `.env.local`.
2. Create a free Supabase project and run `supabase/schema.sql` in the SQL Editor.
3. Paste `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
4. (Optional) Add a free `GOOGLE_GENERATIVE_AI_API_KEY` from Google AI Studio for Gemini 2.5 Flash reasoning.
5. Deploy to **Vercel** free tier and attach `apverdict.com` (and redirect `apverdict.in` → `apverdict.com`).
