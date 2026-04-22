import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { expenses, type Expense } from "@/lib/schema";
import { createExpenseSchema } from "@/lib/validations";
import { rupeesToPaise } from "@/lib/money";
import type { ExpenseDTO } from "@/types/expense";

// ─── Helpers ────────────────────────────────────────────────────────────────

function toDTO(row: Expense): ExpenseDTO {
  return {
    id: row.id,
    amountPaise: row.amountPaise,
    category: row.category,
    description: row.description,
    date: row.date,
    createdAt: row.createdAt.toISOString(),
  };
}

// ─── POST /api/expenses ──────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const { idempotencyKey, amount, category, description, date } = parsed.data;
  const amountPaise = rupeesToPaise(amount);

  // ── Idempotency check ──────────────────────────────────────────────────────
  // If the client retries (network error, page reload, double-click) we return
  // the existing record instead of inserting a duplicate.
  const existing = await db
    .select()
    .from(expenses)
    .where(eq(expenses.idempotencyKey, idempotencyKey))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(toDTO(existing[0]), { status: 200 });
  }

  // ── Insert ─────────────────────────────────────────────────────────────────
  // A unique constraint on idempotency_key also guards against the rare
  // race condition where two identical requests arrive simultaneously.
  try {
    const [created] = await db
      .insert(expenses)
      .values({ idempotencyKey, amountPaise, category, description, date })
      .returning();

    return NextResponse.json(toDTO(created), { status: 201 });
  } catch (err: unknown) {
    // PostgreSQL unique-violation code = 23505
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code: string }).code === "23505"
    ) {
      const race = await db
        .select()
        .from(expenses)
        .where(eq(expenses.idempotencyKey, idempotencyKey))
        .limit(1);
      if (race.length > 0) {
        return NextResponse.json(toDTO(race[0]), { status: 200 });
      }
    }

    console.error("POST /api/expenses:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ─── GET /api/expenses ───────────────────────────────────────────────────────
// Query params:
//   category   — filter by exact category name
//   sort       — "date_desc" sorts by expense date newest-first (default)

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") ?? undefined;

    const rows = await db
      .select()
      .from(expenses)
      .where(category ? eq(expenses.category, category) : undefined)
      // Always sort newest expense date first, then by insertion time for ties.
      .orderBy(desc(expenses.date), desc(expenses.createdAt));

    return NextResponse.json(rows.map(toDTO));
  } catch (err) {
    console.error("GET /api/expenses:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
