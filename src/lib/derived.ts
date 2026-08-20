/**
 * Pure derived-money logic. All functions are deterministic and unit-testable.
 * Totals are always computed from stored rows, never hand-entered.
 */

export interface DebtRow {
  id: string
  name: string
  original_amount_minor: number
  status: 'active' | 'cleared'
  notes: string | null
  created_at: string
  cleared_at: string | null
}

export interface PaymentRow {
  id: string
  debt_id: string
  amount_minor: number
  paid_at: string
  note: string | null
  created_at: string
}

export interface TransactionRow {
  id: string
  kind: 'income' | 'expense'
  description: string
  amount_minor: number
  date: string
  category: 'fixed' | 'variable' | 'occasional'
  recurring: number
  created_at: string
}

/** Per-debt view derived from a debt and its payments. */
export interface DebtView {
  debt: DebtRow
  paid: number
  remaining: number
  percentPaid: number // 0..1
  cleared: boolean
}

export function getDebtView(debt: DebtRow, payments: PaymentRow[]): DebtView {
  const paid = payments.reduce((sum, p) => sum + p.amount_minor, 0)
  const remaining = Math.max(0, debt.original_amount_minor - paid)
  const percentPaid = debt.original_amount_minor > 0 ? paid / debt.original_amount_minor : 1
  const cleared = remaining <= 0

  return { debt, paid, remaining, percentPaid, cleared }
}

export interface Totals {
  totalRemaining: number
  totalOriginal: number
  totalPaid: number
}

/** Totals across a set of debt views. */
export function getTotals(views: DebtView[]): Totals {
  return views.reduce<Totals>(
    (acc, v) => {
      acc.totalRemaining += v.cleared ? 0 : v.remaining
      acc.totalOriginal += v.debt.original_amount_minor
      acc.totalPaid += v.paid

      return acc
    },
    { totalRemaining: 0, totalOriginal: 0, totalPaid: 0 }
  )
}

/** Fraction (0..1) of the original debt that has been eliminated. Safe for 0 original. */
export function percentToGreen(totalRemaining: number, totalOriginal: number): number {
  if (totalOriginal <= 0) return 1

  return Math.min(1, Math.max(0, 1 - totalRemaining / totalOriginal))
}

export function isInMonth(dateStr: string, year: number, month: number): boolean {
  // dateStr expected "YYYY-MM-DD".
  const [y, m] = dateStr.split('-').map(Number)

  return y === year && m === month
}

export interface MonthSummary {
  income: number
  expense: number
  surplus: number
}

/**
 * A recurring transaction counts toward EVERY month; a non-recurring one counts
 * only toward its date's month.
 */
export function getMonthSummary(transactions: TransactionRow[], year: number, month: number): MonthSummary {
  let income = 0
  let expense = 0

  for (const t of transactions) {
    const counts = t.recurring === 1 || isInMonth(t.date, year, month)

    if (!counts) continue
    if (t.kind === 'income') income += t.amount_minor
    else expense += t.amount_minor
  }

  return { income, expense, surplus: income - expense }
}

export interface TrendPoint {
  date: string
  remaining: number
}

/**
 * Build a series of "total remaining debt" over time from payment history.
 * One point per payment date (after applying that date's payments), then a final
 * point for today with the current remaining total.
 */
export function remainingOverTime(debts: DebtRow[], payments: PaymentRow[]): TrendPoint[] {
  const byDebt = new Map<string, PaymentRow[]>()

  for (const p of payments) {
    const list = byDebt.get(p.debt_id) ?? []

    list.push(p)
    byDebt.set(p.debt_id, list)
  }

  const totalRemainingAt = (date: string): number => {
    let total = 0

    for (const debt of debts) {
      const paidToDate = (byDebt.get(debt.id) ?? [])
        .filter(x => x.paid_at <= date)
        .reduce((s, x) => s + x.amount_minor, 0)

      total += Math.max(0, debt.original_amount_minor - paidToDate)
    }

    return total
  }

  const sorted = [...payments].sort((a, b) => a.paid_at.localeCompare(b.paid_at))
  const points: TrendPoint[] = []

  // One point per distinct payment date, in order.
  const seenDates = new Set<string>()

  for (const p of sorted) {
    if (seenDates.has(p.paid_at)) continue
    seenDates.add(p.paid_at)
    points.push({ date: p.paid_at, remaining: totalRemainingAt(p.paid_at) })
  }

  // Final "today" point with the current remaining total.
  const today = new Date().toISOString().slice(0, 10)
  const final = totalRemainingAt('9999-12-31')

  if (points.length === 0 || points[points.length - 1].remaining !== final) {
    points.push({ date: today, remaining: final })
  }

  return points
}
