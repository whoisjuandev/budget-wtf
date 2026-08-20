import { getDb } from './db'
import type { DebtRow, PaymentRow, TransactionRow } from './derived'

/** Debts + their payments, used by server components to derive views. */
export async function listDebts(): Promise<{ debts: DebtRow[]; payments: PaymentRow[] }> {
  const db = getDb()

  const [debts, payments] = await Promise.all([
    db.all<DebtRow>('SELECT * FROM debts'),
    db.all<PaymentRow>('SELECT * FROM payments')
  ])

  return { debts, payments }
}

export async function getDebtDetail(id: string): Promise<{ debt: DebtRow; payments: PaymentRow[] } | null> {
  const db = getDb()
  const debt = await db.first<DebtRow>('SELECT * FROM debts WHERE id = ?', [id])

  if (!debt) return null

  const payments = await db.all<PaymentRow>(
    'SELECT * FROM payments WHERE debt_id = ? ORDER BY paid_at DESC, created_at DESC',
    [id]
  )

  return { debt, payments }
}

/** All transactions (income + expense). */
export async function listTransactions(): Promise<TransactionRow[]> {
  const db = getDb()

  return db.all<TransactionRow>('SELECT * FROM transactions ORDER BY date DESC, created_at DESC')
}
