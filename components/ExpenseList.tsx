"use client";

import useSWR from "swr";
import { useState } from "react";
import { CATEGORIES, CATEGORY_STYLES } from "@/constants/categories";
import { formatINR, sumPaise } from "@/lib/money";
import type { ExpenseDTO } from "@/types/expense";
import CategorySummary from "./CategorySummary";

async function fetcher(url: string): Promise<ExpenseDTO[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch expenses");
  return res.json();
}

function formatDate(iso: string) {
  // Append time so Date doesn't shift by timezone offset
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <td key={i} className="px-6 py-4">
          <div className="h-4 bg-slate-200 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

export default function ExpenseList() {
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showSummary, setShowSummary] = useState(false);

  const apiUrl = `/api/expenses?sort=date_desc${
    categoryFilter ? `&category=${encodeURIComponent(categoryFilter)}` : ""
  }`;

  const { data: expenses, error, isLoading } = useSWR<ExpenseDTO[]>(apiUrl, fetcher);

  const totalPaise = sumPaise(expenses?.map((e) => e.amountPaise) ?? []);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* ── Header / filters ───────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">Expenses</h2>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Category filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Summary toggle */}
            <button
              onClick={() => setShowSummary((v) => !v)}
              className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              {showSummary ? "Hide Summary" : "By Category"}
            </button>
          </div>
        </div>

        {/* ── Table ──────────────────────────────────────────────────────── */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)
              ) : error ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center">
                    <p className="text-sm text-red-500 mb-2">
                      Failed to load expenses.
                    </p>
                    <button
                      onClick={() => window.location.reload()}
                      className="text-xs text-indigo-600 underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : !expenses?.length ? (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center text-slate-400 text-sm">
                    {categoryFilter
                      ? `No expenses found in "${categoryFilter}".`
                      : "No expenses yet. Add your first one above."}
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr
                    key={expense.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDate(expense.date)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          CATEGORY_STYLES[expense.category] ??
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {expense.category}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-700 max-w-xs truncate">
                      {expense.description}
                    </td>
                    <td className="px-6 py-3.5 text-right font-semibold text-slate-800 whitespace-nowrap">
                      {formatINR(expense.amountPaise)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Footer / total ─────────────────────────────────────────────── */}
        {!isLoading && !error && !!expenses?.length && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
            <span className="text-xs text-slate-500">
              {expenses.length} expense{expenses.length !== 1 ? "s" : ""}
              {categoryFilter ? ` · ${categoryFilter}` : ""}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-medium text-slate-500">Total</span>
              <span className="text-lg font-bold text-slate-800">
                {formatINR(totalPaise)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── Category breakdown (nice-to-have) ────────────────────────────── */}
      {showSummary && expenses && expenses.length > 0 && (
        <CategorySummary expenses={expenses} />
      )}
    </div>
  );
}
