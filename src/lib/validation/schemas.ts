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
