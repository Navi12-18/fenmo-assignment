import ExpenseForm from "@/components/ExpenseForm";
import ExpenseList from "@/components/ExpenseList";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* ── Header ─────────────────────────────────────────────────── */}
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl" aria-hidden>💸</span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Expense Tracker
            </h1>
          </div>
          <p className="text-sm text-slate-500 ml-11">
            Record, review, and understand where your money goes.
          </p>
        </header>

        {/* ── Add expense form ───────────────────────────────────────── */}
        <ExpenseForm />

        {/* ── Expense list + summary ─────────────────────────────────── */}
        <ExpenseList />
      </div>
    </main>
  );
}
