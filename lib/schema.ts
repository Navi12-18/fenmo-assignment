import {
  pgTable,
  uuid,
  integer,
  varchar,
  text,
  date,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

/**
 * Amount is stored in paise (₹1 = 100 paise) as a plain INTEGER.
 * Reason: avoids all IEEE-754 floating-point precision issues when summing
 * many rows. The API layer converts to/from rupees (÷100 or ×100).
 */
export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Idempotency key supplied by the client (a UUID generated before each
     * form submission). A UNIQUE constraint ensures that a retried POST with
     * the same key returns the existing record instead of creating a duplicate.
     */
    idempotencyKey: varchar("idempotency_key", { length: 255 })
      .unique()
      .notNull(),

    amountPaise: integer("amount_paise").notNull(), // 1 rupee = 100 paise
    category: varchar("category", { length: 100 }).notNull(),
    description: text("description").notNull(),
    date: date("date").notNull(), // stored as 'YYYY-MM-DD'
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("idx_expenses_category").on(t.category),
    index("idx_expenses_date").on(t.date),
  ]
);

export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
