# BizPilot — Project Documentation

> *Note: This document is a living technical specification and will be updated at the end of the build to reflect the exact deployed implementation.*

## 1. Introduction
BizPilot is a full-stack web application designed to help small retail shop owners manage daily operations—inventory, customers, orders, sales analytics—and get actionable business insights from an integrated AI Business Assistant.

## 2. Problem & Target User
Small retail owners (clothing, perfumes, footwear, groceries, general retail) often track stock and orders in notebooks or scattered spreadsheets. They lack real-time visibility into low-stock items, top-selling products, customer spending, and quick decision support. BizPilot provides a single, mobile-friendly dashboard backed by a persistent database and an AI advisor.

## 3. Features
- **Authentication & Business Profile**: Email/password signup, login, password reset, protected routes, customizable currency and 5 themes.
- **Inventory & Products**: Full CRUD, SKU & category tracking, cost & profit margin calculation, low-stock thresholds, search/filter/sort/pagination, CSV export.
- **Customer Management**: Full CRUD, search, customer detail view with order history and total spend, one-click WhatsApp link.
- **Order Management**: Multi-item order creation with transactional stock deduction, stock validation, status workflow (`pending`, `paid`, `shipped`, `delivered`, `cancelled`), order cancellation with automatic stock restoration, printable invoice.
- **Analytics Dashboard**: Live KPIs, 30-day revenue trend chart, top 5 products bar chart, recent orders, low-stock alerts with quick restock.
- **AI Business Assistant**: Context-aware chatbot powered by OpenRouter API with persistent conversation history, rate limiting, and fallback model handling.

## 4. Technology Stack
- **Next.js (App Router) + TypeScript**: Unified frontend and backend API routes in one deployable unit.
- **Tailwind CSS + shadcn/ui**: Accessible, responsive UI with CSS-variable-driven multi-theme support.
- **Supabase (PostgreSQL + Auth + RLS)**: Hosted database, authentication, and row-level isolation.
- **OpenRouter API**: Server-side LLM access with configurable free models.
- **Zod + React Hook Form**: End-to-end schema validation.
- **Recharts + TanStack Query**: Interactive charts and responsive client caching.
- **Vercel**: Zero-config production hosting.

## 5. System Architecture
```
Browser (Next.js Client + React Query)
   │
   ├──► Next.js App Router Pages & Middleware (Auth Session Refresh)
   │
   └──► Next.js API Route Handlers (/api/*)
           ├──► Supabase PostgreSQL (Auth, RLS, RPCs: create_order, cancel_order)
           └──► OpenRouter API (Server-side only, with compact business snapshot)
```

## 6. Database Design
Tables: `profiles`, `products`, `customers`, `orders`, `order_items`, `chat_conversations`, `chat_messages`.
All user-owned tables enforce Row Level Security (`user_id = auth.uid()`).

## 7. AI Chatbot Design
Each chat request builds a compact (<1,500 tokens) business snapshot from the user's live Supabase data (revenue, top products, low-stock items, recent orders, top customers) and sends it with the last 10 messages to OpenRouter.

## 8. Security Approach
- Server-only `OPENROUTER_API_KEY`.
- `requireUser()` authentication guard on every API route.
- Zod input validation and in-memory per-user rate limiting.
- PostgreSQL Row Level Security (RLS) on all tables.

## 9. Deployment Setup
Deployed on Vercel connected to GitHub, backed by Supabase Cloud.

## 10. Limitations & Future Improvements
- **Limitations**: In-memory rate limiting resets on serverless cold starts; free OpenRouter model availability can vary.
- **Future Improvements**: Redis-backed rate limiting, streaming SSE chat responses, barcode scanning, WhatsApp Business API integration, multi-user staff roles.
