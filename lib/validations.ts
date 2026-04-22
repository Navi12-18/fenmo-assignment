import { z } from "zod";
import { CATEGORIES } from "@/constants/categories";

export const createExpenseSchema = z.object({
  idempotencyKey: z.string().uuid("idempotencyKey must be a valid UUID"),

  amount: z
    .number({ invalid_type_error: "Amount must be a number" })
    .positive("Amount must be greater than 0")
    .max(9_999_999.99, "Amount is too large")
    .finite(),

  category: z.enum([...CATEGORIES] as [string, ...string[]], {
    errorMap: () => ({ message: "Invalid category" }),
  }),

  description: z
    .string()
    .min(1, "Description is required")
    .max(500, "Description must be 500 characters or fewer")
    .trim(),

  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
