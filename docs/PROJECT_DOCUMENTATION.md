# BizPilot — Project Documentation

## 1. Introduction
**BizPilot** is a full-stack business management MVP built for small retail shop owners. It unifies inventory tracking, customer management, transactional order processing, live sales analytics, and an OpenRouter-powered AI Business Assistant in a single responsive Next.js application backed by Supabase PostgreSQL.

## 2. Problem & Target User
Small shop owners (clothing, perfumes, footwear, groceries, general retail) commonly track stock and orders using paper notebooks or scattered spreadsheets. This leads to overselling out-of-stock items, missing restock alerts, losing customer purchase history, and lacking quick insights into revenue trends. BizPilot solves this with an intuitive, mobile-friendly web app that requires zero technical setup to use daily.

## 3. Features (Grouped)
- **Authentication & Multi-Tenant Profile**: Email/password signup, login, password reset, cookie-based SSR session protection (`src/middleware.ts`), customizable shop currency (`PKR`, `USD`, `EUR`, `GBP`, `AED`, `SAR`), and 5 persistent color themes (`Creamy`, `Midnight`, `Ocean`, `Forest`, `Rose Sunset`).
- **Inventory & Products (`/products`, `/products/[id]`)**: Full CRUD, SKU and category tracking, selling price vs. cost profit margin calculation, low-stock threshold alerts, server-side search/filter/sort/pagination, product sales history, and client-side CSV export.
- **Customer Management (`/customers`, `/customers/[id]`)**: Full CRUD, search by name/phone/email, pagination, customer detail view with lifetime spend and order history, and one-click `wa.me` WhatsApp messaging links.
- **Order Processing & Invoicing (`/orders`, `/orders/new`, `/orders/[id]`)**: Multi-item order builder with searchable customer/product selectors, atomic stock deduction via PostgreSQL `create_order` RPC, status workflow (`pending`, `paid`, `shipped`, `delivered`), atomic order cancellation & stock restoration via `cancel_order` RPC, and print-ready invoice stylesheet.
- **Analytics Dashboard (`/dashboard`)**: Live KPIs (Total Revenue, Orders This Month, Total Products, Total Customers, Low Stock Count), 30-day revenue area chart, top 5 products horizontal bar chart, recent orders table, low-stock quick restock dialog, and a quick "Ask BizPilot AI" bar.
- **AI Business Assistant (`/assistant`)**: Context-aware chatbot using OpenRouter API, persistent conversations and messages in PostgreSQL, suggested question chips, markdown table rendering (`react-markdown` + `remark-gfm`), copy button, and retry handling.

## 4. Technology Stack & Reasons
| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript strict | Unified frontend + backend API routes in one deployable unit |
| Styling | Tailwind CSS + CSS variables + `shadcn/ui` + `lucide-react` | Accessible components and instant 5-theme switching without hardcoded colors |
| Database & Auth | Supabase (PostgreSQL + Auth + RLS) | Managed PostgreSQL, built-in Auth, and row-level data isolation |
| AI | OpenRouter API (server-side only) | Flexible access to free LLMs via environment variables with fallback support |
| Validation & Forms | Zod + React Hook Form | Shared schema validation on both client forms and API routes |
| Charts & State | Recharts + TanStack Query | Responsive theme-aware charts and fast client cache invalidation |
| Hosting | Vercel | Zero-config Next.js deployment with environment variable management |

## 5. System Architecture
```
Browser (Next.js App Router Client + TanStack Query)
   │
   ├──► Next.js Middleware (src/middleware.ts)
   │       └─► Refreshes Supabase Auth session & protects /(app) routes
   │
   └──► Next.js Route Handlers (/api/*)
           ├──► Supabase PostgreSQL (RLS + RPCs: create_order, cancel_order)
           └──► OpenRouter API (Server-side only: /api/chat)
```

## 6. Database Design
Defined in `supabase/schema.sql`:
- `profiles` (`id`, `full_name`, `business_name`, `currency`, `theme`, `created_at`) — auto-created on signup via `handle_new_user()` trigger.
- `products` (`id`, `user_id`, `name`, `sku`, `category`, `description`, `price`, `cost`, `stock`, `low_stock_threshold`, `is_active`, `created_at`, `updated_at`).
- `customers` (`id`, `user_id`, `name`, `phone`, `email`, `address`, `notes`, `created_at`).
- `orders` (`id`, `user_id`, `customer_id`, `order_number`, `status`, `total`, `notes`, `created_at`).
- `order_items` (`id`, `order_id`, `product_id`, `product_name`, `quantity`, `unit_price`) — snapshots `product_name` and `unit_price` so order history stays accurate even if products are edited or deleted.
- `chat_conversations` (`id`, `user_id`, `title`, `created_at`) and `chat_messages` (`id`, `conversation_id`, `user_id`, `role`, `content`, `created_at`).

## 7. AI Chatbot Design
- **Context Building (`src/lib/chat-context.ts`)**: On each `POST /api/chat`, the server queries the user's live data and builds a compact (<1,500 tokens) plain-text snapshot containing shop name, currency, revenue totals, top 5 products (last 30 days), low/out-of-stock items, top 5 customers by spend (names and totals only—no PII such as emails/phones/addresses), and 10 recent orders.
- **Prompt & Safety (`src/lib/openrouter.ts`)**: System prompt instructs the assistant to rely strictly on the snapshot, reply in the user's language (including Roman Urdu/Hinglish), refuse off-topic requests, and never reveal secrets.
- **Resilience**: 25-second `AbortController` timeout, automatic single retry on `OPENROUTER_FALLBACK_MODEL` for 429/5xx/404 errors, and per-user rate limiting (20 requests/minute) via `src/lib/rate-limit.ts`.

## 8. Security Approach
- `OPENROUTER_API_KEY` is strictly server-side (never prefixed with `NEXT_PUBLIC_`).
- Every API route calls `requireUser()` (`src/lib/supabase/server.ts`) and rejects unauthenticated requests with `401`.
- Every input is validated with Zod (`src/lib/validators.ts`), and `user_id` is always derived from `auth.uid()`—never from client payloads.
- PostgreSQL Row Level Security (RLS) is enabled on all 7 tables as a second line of defense.

## 9. Deployment Setup
Hosted on **Vercel** connected to GitHub, with **Supabase Cloud** for PostgreSQL and Auth. Environment variables are configured in Vercel Project Settings, and the live Vercel URL is registered in Supabase Auth URL Configuration.

## 10. Limitations & Future Improvements
- **Limitations**: In-memory rate limiting resets on serverless cold starts; free OpenRouter model availability can change over time.
- **Future Improvements**: Redis-backed distributed rate limiting, Server-Sent Events (SSE) streaming chat responses, barcode scanning, direct WhatsApp Business API integration, and multi-user staff roles.
