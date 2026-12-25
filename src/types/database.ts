export const THEME_IDS = [
  "creamy",
  "midnight",
  "ocean",
  "forest",
  "rose-sunset",
  "lavender",
  "slate",
  "noir",
  "mint",
  "sage",
  "cherry",
  "coral",
  "sand",
  "amber",
  "arctic",
  "berry",
  "plum",
  "cobalt",
  "deep-midnight",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type CurrencyCode = "PKR" | "USD" | "EUR" | "GBP" | "AED" | "SAR";

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface Profile {
  id: string;
  full_name: string | null;
  business_name: string | null;
  currency: CurrencyCode;
  theme: ThemeId;
  created_at: string;
}

export interface Product {
  id: string;
  user_id: string;
  name: string;
  sku: string | null;
  category: string | null;
  description: string | null;
  price: number;
  cost: number;
  stock: number;
  low_stock_threshold: number;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  customer_id: string | null;
  order_number: number;
  status: OrderStatus;
  total: number;
  notes: string | null;
  is_demo: boolean;
  created_at: string;
  customer?: Pick<Customer, "id" | "name" | "phone" | "email"> | null;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface ChatConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface ApiErrorPayload {
  message: string;
  code: string;
}

export interface ApiResponse<T> {
  data: T | null;
  error: ApiErrorPayload | null;
}
