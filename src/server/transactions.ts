'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { requireSession } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { randomId } from '@/lib/db/sqlite-local'
import { toMinor } from '@/lib/money'

export type ActionResult = { ok: true } | { ok: false; error: string }

const kindSchema = z.enum(['income', 'expense'])
const categorySchema = z.enum(['fixed', 'variable', 'occasional'])

const transactionSchema = z.object({
  kind: kindSchema,
  description: z.string().trim().min(1, 'La descripción es obligatoria').max(120),
  amount: z.string().or(z.number()),
  date: z.string().min(1, 'La fecha es obligatoria'),
  category: categorySchema.default('variable'),
  recurring: z.preprocess(v => (v === 'on' || v === true || v === '1' ? 1 : 0), z.number().int().min(0).max(1))
})

export async function createTransaction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession()

  const parsed = transactionSchema.safeParse({
    kind: formData.get('kind'),
    description: formData.get('description'),
    amount: formData.get('amount'),
    date: formData.get('date'),
    category: formData.get('category'),
    recurring: formData.get('recurring')
  })

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }

  const amount = toMinor(parsed.data.amount)

  if (amount <= 0) return { ok: false, error: 'El monto debe ser mayor a cero' }

  const db = getDb()

  await db.run(
    'INSERT INTO transactions (id, kind, description, amount_minor, date, category, recurring) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      randomId('tx'),
      parsed.data.kind,
      parsed.data.description,
      amount,
      parsed.data.date,
      parsed.data.category,
      parsed.data.recurring
    ]
  )
  revalidatePath('/summary')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function deleteTransaction(formData: FormData): Promise<ActionResult> {
  await requireSession()

  const id = String(formData.get('id') ?? '')
  const db = getDb()

  await db.run('DELETE FROM transactions WHERE id = ?', [id])
  revalidatePath('/summary')
  revalidatePath('/dashboard')

  return { ok: true }
}
