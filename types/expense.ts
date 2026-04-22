/** Shape returned by GET /api/expenses */
export interface ExpenseDTO {
  id: string;
  /** Amount in paise (integer). Divide by 100 to get rupees. */
  amountPaise: number;
  category: string;
  description: string;
  /** ISO date string YYYY-MM-DD */
  date: string;
  createdAt: string;
}
