# BizPilot — AI-Powered Business Assistant MVP

A full-stack business management web application for small retail shop owners (clothing, perfumes, footwear, groceries, general retail) with inventory tracking, customer management, transactional order processing, live analytics, and an OpenRouter-powered AI Business Assistant.

- **Live Demo**: _Coming soon (Vercel deployment URL will be added in Phase 6)_
- **Repository**: _GitHub URL will be added once pushed_

## Features
- **Authentication & Multi-Tenant Security**: Email/password signup, login, password reset, and Row Level Security (RLS) via Supabase Auth.
- **Dashboard Analytics**: Real-time revenue KPIs, 30-day revenue trend chart, top 5 products bar chart, recent orders, and low-stock quick restock.
- **Products & Inventory**: Full CRUD, SKU & category tracking, profit margin calculation, low-stock alerts, server-side search/filter/sort/pagination, and CSV export.
- **Customers**: Full CRUD, search, customer detail page with order history and total spend, and one-click WhatsApp messaging link.
- **Orders & Invoicing**: Multi-item order creation with atomic stock deduction, status workflow (`pending`, `paid`, `shipped`, `delivered`, `cancelled`), cancellation with automatic stock restoration, and print-ready invoice view.
- **AI Business Assistant**: Context-aware chatbot powered by OpenRouter with streaming replies, Markdown, suggested prompts, persistent history, copy, stop, and retry controls.
- **Public Customer Chat**: A shareable shop catalog and floating chat button that answers from active public product information only.
- **19 Switchable Themes**: 19 accessible color palettes, including Light, Creamy, Mint, Lavender, Dark, Noir, Midnight, Forest, Rose Sunset, Slate, Sage, Cherry, Coral, Sand, Amber, Arctic, Berry, Plum, and Cobalt — persisted in `localStorage` and user profile.

## Tech Stack
- **Framework**: Next.js (App Router, TypeScript strict)
- **Styling**: Tailwind CSS + CSS variables + `shadcn/ui` + `lucide-react`
- **Database & Auth**: Supabase (PostgreSQL + Auth + RLS)
- **AI**: OpenRouter API (server-side route handler only)
- **Validation & Forms**: Zod + React Hook Form
- **Charts & Client State**: Recharts + TanStack Query
- **Deployment**: Vercel + Upstash Redis for shared API rate limiting

## Architecture Overview
```
Browser (Next.js Client + React Query)
   ├──► Next.js App Router & Middleware (Session Refresh & Route Protection)
   └──► Next.js API Route Handlers (/api/*)
           ├──► Supabase PostgreSQL (Auth, RLS, create_order / cancel_order RPCs)
           └──► OpenRouter API (Server-side only with compact business snapshot)
```

## Folder Structure
- `src/app/` — Public landing page, `(auth)` pages, `(app)` authenticated pages, and `api/` route handlers
- `src/components/` — `ui/` (shadcn/ui), `layout/`, `products/`, `customers/`, `orders/`, `dashboard/`, `chat/`
- `src/lib/` — Supabase clients, OpenRouter wrapper, chat context builder, Zod validators, formatters, themes, rate limiter
- `src/types/` — TypeScript database and API types
- `supabase/` — `schema.sql` and `seed.sql`
- `docs/` — `PROJECT_DOCUMENTATION.md`

## Local Setup
1. **Clone & Install**
   ```bash
   git clone <your-repo-url>
   cd bizpilot
   npm install
   ```
2. **Create Supabase Project & Run Schema**
   - Create a free project at [supabase.com](https://supabase.com).
   - Open the **SQL Editor** and run the contents of `supabase/schema.sql`.
   - Run the SQL files in `supabase/migrations/` in date order. In particular, `20261223_authenticated_app_access.sql` grants the signed-in API role access while keeping the existing per-user RLS policies, `20261225_demo_data.sql` adds safely removable demo records, `20261225_public_shop_chat.sql` adds a narrowly scoped public catalog RPC, and `20261226_product_listing_performance.sql` adds a product-listing RPC and index. These migrations do not drop or recreate tables.
3. **Configure Environment Variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase URL, anon key, and OpenRouter API key.
   > Set `OPENROUTER_API_KEY` to a valid OpenRouter key. `OPENROUTER_MODEL` is optional and defaults to `openai/gpt-4o-mini`.
   Configure the Upstash Redis REST URL and token too; rate-limited API routes fail closed with `503` if the shared store is unavailable.
4. **Run Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Environment Variables
| Variable | Where to Get It | Visibility |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Project Settings → API | Public |
| `NEXT_PUBLIC_SITE_URL` | Canonical site origin, e.g. the production Vercel URL | Public |
| `NEXT_PUBLIC_APP_URL` | Optional legacy fallback for the site URL | Public |
| `OPENROUTER_API_KEY` | OpenRouter Keys Dashboard | **Server-only secret; never use `NEXT_PUBLIC_`** |
| `OPENROUTER_MODEL` | OpenRouter model ID; optional (defaults to `openai/gpt-4o-mini`) | Server only |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST API | Server only |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST API | **Server-only secret; never use `NEXT_PUBLIC_`** |

`NEXT_PUBLIC_APP_URL` is an optional legacy fallback; prefer `NEXT_PUBLIC_SITE_URL`. Vercel supplies `VERCEL_URL`, `VERCEL_BRANCH_URL`, and `NODE_ENV` automatically, so do not add those yourself. `SUPABASE_SERVICE_ROLE_KEY` is not used by this app and should not be configured.

## Deployment (Vercel)
1. Push this repository to GitHub.
2. Import the repository in Vercel (Framework: Next.js).
3. Apply the dated SQL migrations in `supabase/migrations/` (including `20261226_product_listing_performance.sql`), then add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in Vercel Project Settings. Add `OPENROUTER_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` as server-only environment variables; `OPENROUTER_MODEL` is optional. Do not add a Supabase service-role key.
4. Set `NEXT_PUBLIC_SITE_URL` to your production origin before deploying, then add `/auth/callback` to the Supabase Auth redirect allowlist.

## Screenshots
_Screenshots can be captured from the live deployment._

## Teacher Demo Script (3 Minutes)
1. **Sign up & Theme**: Open the landing page, click **Get started**, create an account, and choose any of the 19 palettes from the top-bar theme menu.
2. **Load Sample Data / Add Product**: Go to **Settings → Load demo data** (or add a product in **Products**), then test search, category filter, and CSV export. Demo records can be removed from Settings.
3. **Create & Cancel an Order**: Open **Orders → New order**, pick a customer and products, click **Create order** (stock decreases automatically), then view the printable invoice or cancel to verify stock restoration.
4. **Live Dashboard**: Open **Dashboard** to inspect total revenue, 30-day revenue area chart, top 5 products bar chart, and quick-restock a low-stock item.
5. **AI & Customer Chat**: Open **AI Assistant** to try streaming replies and chat history. In **Settings → Customer chat**, preview or copy the public shop link and ask the customer assistant about active products.

## Troubleshooting
- **AI Assistant returns 503 or model error**: Verify `OPENROUTER_API_KEY` and check that `OPENROUTER_MODEL` is still active on OpenRouter.
- **Public customer chat is unavailable**: Apply `20261225_public_shop_chat.sql` and verify the Supabase anon key is configured; the public chat never uses a service-role key.
- **Auth redirects to `/login` after signup**: If email confirmation is enabled in Supabase, check your inbox or disable "Confirm email" in Supabase Authentication → Providers → Email for local testing.
