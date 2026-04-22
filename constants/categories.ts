export const CATEGORIES = [
  "Food & Dining",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health & Medical",
  "Bills & Utilities",
  "Education",
  "Travel",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_STYLES: Record<string, string> = {
  "Food & Dining": "bg-orange-100 text-orange-800 border-orange-200",
  Transport: "bg-blue-100 text-blue-800 border-blue-200",
  Shopping: "bg-pink-100 text-pink-800 border-pink-200",
  Entertainment: "bg-purple-100 text-purple-800 border-purple-200",
  "Health & Medical": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Bills & Utilities": "bg-red-100 text-red-800 border-red-200",
  Education: "bg-yellow-100 text-yellow-800 border-yellow-200",
  Travel: "bg-cyan-100 text-cyan-800 border-cyan-200",
  Other: "bg-slate-100 text-slate-700 border-slate-200",
};
