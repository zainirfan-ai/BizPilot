import { z } from "zod";
import { THEME_IDS } from "@/types/database";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  business_name: z.string().trim().min(2, "Business name must be at least 2 characters").max(120),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required").max(100).optional(),
  business_name: z.string().trim().min(1, "Business name is required").max(120).optional(),
  currency: z.enum(["PKR", "USD", "EUR", "GBP", "AED", "SAR"]).optional(),
  theme: z.enum(THEME_IDS).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(150),
  sku: z.string().trim().max(60).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  price: z
    .union([z.number(), z.string().trim().min(1, "Price is required")])
    .transform(Number)
    .pipe(z.number().finite().gt(0, "Price must be greater than 0")),
  cost: z.coerce.number().finite().min(0, "Cost must be 0 or more").default(0),
  stock: z
    .union([z.number(), z.string().trim().min(1, "Stock quantity is required")])
    .transform(Number)
    .pipe(
      z
        .number()
        .finite()
        .int("Stock must be a whole number")
        .min(0, "Stock cannot be negative")
    ),
  low_stock_threshold: z.coerce
    .number()
    .finite()
    .int("Threshold must be a whole number")
    .min(0, "Threshold cannot be negative")
    .default(5),
  is_active: z.boolean().default(true),
});

export const productUpdateSchema = productSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, "At least one product field is required");

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(150),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .refine((val) => !val || /^[+\d\s()-]{6,25}$/.test(val), "Invalid phone number"),
  email: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .refine((val) => !val || z.string().email().safeParse(val).success, "Invalid email address"),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const customerUpdateSchema = customerSchema.partial();

export const createOrderSchema = z.object({
  customer_id: z.string().uuid("Invalid customer").optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid("Invalid product"),
        quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
      })
    )
    .min(1, "Order must contain at least one item"),
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum(["pending", "paid", "shipped", "delivered"]),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().uuid("Invalid conversation ID").optional(),
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message is too long (max 2000 characters)"),
});

export const publicChatRequestSchema = z.object({
  shopId: z.string().uuid("Invalid shop"),
  message: chatRequestSchema.shape.message,
});
