/**
 * Seed the LOCAL dev database (data/budget.db) with sample data for a manual
 * walkthrough. Uses current year/month so the monthly summary has content.
 * Not intended for Cloudflare D1.
 */
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'

mkdirSync('data', { recursive: true })
const db = new DatabaseSync('data/budget.db')
const y = new Date().getFullYear()
const m = String(new Date().getMonth() + 1).padStart(2, '0')
const d = String(new Date().getDate()).padStart(2, '0')
const today = `${y}-${m}-${d}`

db.exec(`
  DELETE FROM payments; DELETE FROM debts; DELETE FROM transactions;
`)

const debts = [
  { id: 'debt_visa', name: 'Tarjeta Visa', original: 50000000 },
  { id: 'debt_prestamo', name: 'Préstamo personal', original: 80000000 }
]

const insDebt = db.prepare('INSERT INTO debts (id, name, original_amount_minor, notes) VALUES (?, ?, ?, ?)')

for (const t of debts) insDebt.run(t.id, t.name, t.original, 'Cuota mensual')

const insPay = db.prepare('INSERT INTO payments (id, debt_id, amount_minor, paid_at, note) VALUES (?, ?, ?, ?, ?)')

insPay.run('pay_1', 'debt_visa', 15000000, `${y}-01-05`, 'Transferencia')
insPay.run('pay_2', 'debt_visa', 15000000, `${y}-02-05`, 'Transferencia')
insPay.run('pay_3', 'debt_prestamo', 20000000, `${y}-01-15`, 'Efectivo')

const insTx = db.prepare(
  'INSERT INTO transactions (id, kind, description, amount_minor, date, category, recurring) VALUES (?, ?, ?, ?, ?, ?, ?)'
)

insTx.run('tx_1', 'income', 'Sueldo', 60000000, today, 'fixed', 1)
insTx.run('tx_2', 'income', 'Freelance', 15000000, today, 'variable', 0)
insTx.run('tx_3', 'expense', 'Alquiler', 25000000, today, 'fixed', 1)
insTx.run('tx_4', 'expense', 'Supermercado', 12000000, today, 'variable', 0)

console.log('Seeded local data/budget.db')
