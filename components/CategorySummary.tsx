"use client";

import { CATEGORY_STYLES } from "@/constants/categories";
import { formatINR, sumPaise } from "@/lib/money";
import type { ExpenseDTO } from "@/types/expense";

interface Props {
  expenses: ExpenseDTO[];
}

export default function CategorySummary({ expenses }: Props) {
  // Aggregate totals per category
  const breakdown = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amountPaise;
    return acc;
  }, {});

  const sorted = Object.entries(breakdown).sort((a, b) => b[1] - a[1]);
  const grandTotal = sumPaise(Object.values(breakdown));

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Spending by Category</h3>

      <ul className="space-y-3">
        {sorted.map(([category, paise]) => {
          const pct = grandTotal > 0 ? Math.round((paise / grandTotal) * 100) : 0;

          return (
            <li key={category}>
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                    CATEGORY_STYLES[category] ?? "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  {category}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-slate-400">{pct}%</span>
                  <span className="text-sm font-semibold text-slate-800">{formatINR(paise)}</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
