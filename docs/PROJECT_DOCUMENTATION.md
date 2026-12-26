# BizPilot — Project Documentation

## 1. Introduction
**BizPilot** is a full-stack business management MVP built for small retail shop owners. It unifies inventory tracking, customer management, transactional order processing, live sales analytics, and an OpenRouter-powered AI Business Assistant in a single responsive Next.js application backed by Supabase PostgreSQL.

## 2. Problem & Target User
Small shop owners (clothing, perfumes, footwear, groceries, general retail) commonly track stock and orders using paper notebooks or scattered spreadsheets. This leads to overselling out-of-stock items, missing restock alerts, losing customer purchase history, and lacking quick insights into revenue trends. BizPilot solves this with an intuitive, mobile-friendly web app that requires zero technical setup to use daily.

## 3. Features (Grouped)
- **Authentication & Multi-Tenant Profile**: Email/password signup, login, password reset, cookie-based SSR session protection (`src/proxy.ts`), customizable shop currency (`PKR`, `USD`, `EUR`, `GBP`, `AED`, `SAR`), and 19 persistent color themes.
- **Inventory & Products (`/products`, `/products/[id]`)**: Full CRUD, SKU and category tracking, selling price vs. cost profit margin calculation, low-stock threshold alerts, server-side search/filter/sort/pagination, product sales history, and client-side CSV export.
- **Customer Management (`/customers`, `/customers/[id]`)**: Full CRUD, search by name/phone/email, pagination, customer detail view with lifetime spend and order history, and one-click `wa.me` WhatsApp messaging links.
- **Order Processing & Invoicing (`/orders`, `/orders/new`, `/orders/[id]`)**: Multi-item order builder with searchable customer/product selectors, atomic stock deduction via PostgreSQL `create_order` RPC, status workflow (`pending`, `paid`, `shipped`, `delivered`), atomic order cancellation & stock restoration via `cancel_order` RPC, and print-ready invoice stylesheet.
- **Analytics Dashboard (`/dashboard`)**: Live KPIs (Total Revenue, Orders This Month, Total Products, Total Customers, Low Stock Count), 30-day revenue area chart, top 5 products horizontal bar chart, recent orders table, low-stock quick restock dialog, and a quick "Ask BizPilot AI" bar. Empty accounts show zero KPIs and a getting-started action.
- **AI Business Assistant (`/assistant`)**: Context-aware chatbot using OpenRouter API, token-streamed replies, persistent conversation history, suggested questions, Markdown rendering, copy, stop, and retry controls. User and assistant messages are stored together after a successful response.
- **Public Customer Chat (`/chat/[shopId]`)**: A shareable product catalog with a floating chat widget. The assistant can use only the shop name, currency, and active public product details; public requests are rate-limited.
- **Opt-in demo data**: Settings can load three marked demo products plus related customers and orders for the signed-in user, or remove only those demo records.

## 4. Technology Stack & Reasons
| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript strict | Unified frontend + backend API routes in one deployable unit |
| Styling | Tailwind CSS + CSS variables + `shadcn/ui` + `lucide-react` | Accessible components and instant 19-theme switching without hardcoded colors |
| Database & Auth | Supabase (PostgreSQL + Auth + RLS) | Managed PostgreSQL, built-in Auth, and row-level data isolation |
| AI | OpenRouter API (server-side only) | Configurable model and a private server-side API key |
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
           ├──► Supabase PostgreSQL (RLS + order RPCs + public catalog RPC)
           └──► OpenRouter API (server-only streaming with private or public-safe context)
```

## 6. Database Design
Defined in `supabase/schema.sql`:
- `profiles` (`id`, `full_name`, `business_name`, `currency`, `theme`, `created_at`) — auto-created on signup via `handle_new_user()` trigger.
- `products` (`id`, `user_id`, `name`, `sku`, `category`, `description`, `price`, `cost`, `stock`, `low_stock_threshold`, `is_active`, `is_demo`, `created_at`, `updated_at`).
- `customers` (`id`, `user_id`, `name`, `phone`, `email`, `address`, `notes`, `is_demo`, `created_at`).
- `orders` (`id`, `user_id`, `customer_id`, `order_number`, `status`, `total`, `notes`, `is_demo`, `created_at`).
- `order_items` (`id`, `order_id`, `product_id`, `product_name`, `quantity`, `unit_price`) — snapshots `product_name` and `unit_price` so order history stays accurate even if products are edited or deleted.
- `chat_conversations` (`id`, `user_id`, `title`, `created_at`) and `chat_messages` (`id`, `conversation_id`, `user_id`, `role`, `content`, `created_at`).
- The public-shop-chat migration adds a narrowly scoped RPC returning a shop's public name/currency and up to 100 active product names, categories, descriptions, and prices. It does not create, drop, or recreate tables.

## 7. AI Chatbot Design
- **Context Building (`src/lib/chat-context.ts`)**: On each `POST /api/chat`, the server queries the user's live data and builds a compact (<1,500 tokens) plain-text snapshot containing shop name, currency, revenue totals, top 5 products (last 30 days), low/out-of-stock items, top 5 customers by spend (names and totals only—no PII such as emails/phones/addresses), and 10 recent orders.
- **Prompt & Safety (`src/lib/openrouter.ts`)**: System prompt instructs the assistant to rely strictly on the snapshot, reply in the user's language (including Roman Urdu/Hinglish), refuse off-topic requests, and never reveal secrets.
- **Resilience**: 25-second timeout for standard requests, 60-second abortable streaming requests, clear server-side provider error logging, and shared Upstash Redis rate limits via `src/lib/rate-limit.ts` (20 authenticated AI requests/minute). `OPENROUTER_MODEL` defaults to `openai/gpt-4o-mini`.
- The customer assistant uses a separate prompt and public-only catalog snapshot; it has no customer, order, stock-count, or owner-chat access. Public chat is rate-limited by client IP.

## 8. Security Approach
- `OPENROUTER_API_KEY` is strictly server-side (never prefixed with `NEXT_PUBLIC_`).
- Authenticated business API routes call `requireUser()` (`src/lib/supabase/server.ts`) and reject unauthenticated requests with `401`. The public customer-chat endpoint validates inputs and accesses only the public catalog RPC.
- Every input is validated with Zod (`src/lib/validators.ts`), and `user_id` is always derived from `auth.uid()`—never from client payloads.
- PostgreSQL Row Level Security (RLS) is enabled on all business tables as a second line of defense. Demo-data RPCs run as the authenticated caller and operate only on that user's records.
- The public catalog RPC is `SECURITY DEFINER` but returns only explicitly selected public shop/catalog fields for active products; it does not expose direct table access or private business data.
- Dynamic authenticated pages and public shop chat use per-request script nonces; the static theme initializer is hash-allowlisted. Inline styles remain allowed for existing UI style props. Static marketing pages retain inline allowances needed by Next.js hydration, with SRI enabled for generated script assets.

## 9. Deployment Setup
Hosted on **Vercel** connected to GitHub, with **Supabase Cloud** for PostgreSQL and Auth. Apply the dated SQL migrations in `supabase/migrations/` to existing projects; the authenticated-access migration is required for PostgREST table grants, the demo-data migration adds demo flags and per-user RPCs, the public-shop-chat migration adds the read-only public catalog RPC, and `20261226_product_listing_performance.sql` adds the RLS-scoped product-listing RPC and supporting index without recreating tables. Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel for shared rate limiting, and keep them server-only alongside `OPENROUTER_API_KEY`; no Supabase service-role key is needed.

## 10. Limitations & Future Improvements
- **Limitations**: Static marketing pages retain inline CSP allowances for Next.js hydration; dynamic app/chat pages use per-request nonces. Free OpenRouter model availability can change over time.
- **Future Improvements**: Barcode scanning, direct WhatsApp Business API integration, and multi-user staff roles.
