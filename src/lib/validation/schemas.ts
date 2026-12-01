import { z } from "zod";

/** Single source of truth for shape validation across features. */
export const createOrderSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  customerName: z.string().min(1).max(120),
  customerPhone: z
    .string()
    .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi mobile number"),
  address: z.string().min(10).max(500),
  paymentMethod: z.enum(["cod", "bkash", "nagad"]),
  senderNumber: z.string().optional(),
  transactionId: z.string().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const idParamSchema = z.string().min(1).max(100);

/* ─────────────────────────── auth ─────────────────────────── */

/** Emails are normalized (lowercase, trimmed) before anything else runs. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(200)
  // Keep it memorable-but-strong: refuse trivially weak values, allow unicode.
  .refine((v) => !/^(password|12345678|qwerty|00000000|abcdefgh)/i.test(v), {
    message: "Password is too common",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
  turnstileToken: z.string().max(2048).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi mobile number"),
  email: emailSchema,
  password: passwordSchema,
  turnstileToken: z.string().max(2048).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/* ─────────────────────────── admin actions ─────────────────────────── */

export const orderTransitionSchema = z.object({
  orderId: z.string().min(1).max(64),
  toStatus: z.enum([
    "pending",
    "confirmed",
    "processing",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "returned",
  ]),
  note: z.string().trim().max(500).optional(),
});

export type OrderTransitionInput = z.infer<typeof orderTransitionSchema>;

export const paymentVerifySchema = z.object({
  paymentId: z.string().min(1).max(64),
});

