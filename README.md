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
- **AI Business Assistant**: Context-aware chatbot powered by OpenRouter API with persistent conversation history, suggested prompts, and markdown tables.
- **5 Switchable Themes**: Creamy (default), Midnight (dark), Ocean, Forest, and Rose Sunset — persisted in both `localStorage` and user profile.

## Tech Stack
- **Framework**: Next.js (App Router, TypeScript strict)
- **Styling**: Tailwind CSS + CSS variables + `shadcn/ui` + `lucide-react`
- **Database & Auth**: Supabase (PostgreSQL + Auth + RLS)
- **AI**: OpenRouter API (server-side route handler only)
- **Validation & Forms**: Zod + React Hook Form
- **Charts & Client State**: Recharts + TanStack Query
- **Deployment**: Vercel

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
3. **Configure Environment Variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase URL, anon key, and OpenRouter API key.
   > **Free OpenRouter Models**: Free models on OpenRouter change frequently. Check the current free model list at [openrouter.ai/models?max_price=0](https://openrouter.ai/models?max_price=0) and set `OPENROUTER_MODEL` / `OPENROUTER_FALLBACK_MODEL` in `.env.local` (never hardcode model names in source files).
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
| `OPENROUTER_API_KEY` | OpenRouter Keys Dashboard | **Secret (Server only)** |
| `OPENROUTER_MODEL` | OpenRouter Models (`:free`) | Server only |
| `OPENROUTER_FALLBACK_MODEL` | OpenRouter Models (`:free`) | Server only |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` or Vercel URL | Public |
| `NEXT_PUBLIC_APP_NAME` | `BizPilot` | Public |

## Deployment (Vercel)
1. Push this repository to GitHub.
2. Import the repository in Vercel (Framework: Next.js).
3. Add all environment variables from `.env.example` in Vercel Project Settings.
4. Deploy, then update `NEXT_PUBLIC_APP_URL` and Supabase Auth Redirect URLs to your live Vercel domain.

## Screenshots
_Screenshots can be captured from the live deployment._

## Teacher Demo Script (3 Minutes)
1. **Sign up & Theme**: Open the landing page, click **Get started**, create an account, and switch the top-bar palette between **Creamy**, **Midnight**, **Ocean**, **Forest**, and **Rose Sunset**.
2. **Load Sample Data / Add Product**: Go to **Settings → Load sample data** (or add a product in **Products**), then test search, category filter, and CSV export.
3. **Create & Cancel an Order**: Open **Orders → New order**, pick a customer and products, click **Create order** (stock decreases automatically), then view the printable invoice or cancel to verify stock restoration.
4. **Live Dashboard**: Open **Dashboard** to inspect total revenue, 30-day revenue area chart, top 5 products bar chart, and quick-restock a low-stock item.
5. **AI Business Assistant**: Open **AI Assistant**, click **"What sold best this month?"** or **"Which products are low on stock?"**, refresh the page to confirm chat history persists, and copy a generated WhatsApp message.

## Troubleshooting
- **AI Assistant returns 503 or model error**: Verify `OPENROUTER_API_KEY` and check that `OPENROUTER_MODEL` is still active on OpenRouter.
- **Auth redirects to `/login` after signup**: If email confirmation is enabled in Supabase, check your inbox or disable "Confirm email" in Supabase Authentication → Providers → Email for local testing.
