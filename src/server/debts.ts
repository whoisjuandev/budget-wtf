'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { requireSession } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { randomId } from '@/lib/db/sqlite-local'
import { toMinor } from '@/lib/money'

export type ActionResult = { ok: true } | { ok: false; error: string }

const debtSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(120, 'Máximo 120 caracteres'),
  original: z.string().or(z.number()),
  notes: z.string().trim().max(500).optional().default('')
})

const paymentSchema = z.object({
  debtId: z.string().min(1),
  amount: z.string().or(z.number()),
  date: z.string().min(1, 'La fecha es obligatoria'),
  note: z.string().trim().max(300).optional().default('')
})

export async function createDebt(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession()

  const parsed = debtSchema.safeParse({
    name: formData.get('name'),
    original: formData.get('original'),
    notes: formData.get('notes')
  })

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }

  const original = toMinor(parsed.data.original)

  if (original <= 0) return { ok: false, error: 'El monto debe ser mayor a cero' }

  const db = getDb()

  await db.run('INSERT INTO debts (id, name, original_amount_minor, notes) VALUES (?, ?, ?, ?)', [
    randomId('debt'),
    parsed.data.name,
    original,
    parsed.data.notes || null
  ])
  revalidatePath('/debts')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function updateDebt(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession()

  const id = String(formData.get('id') ?? '')

  const parsed = debtSchema.safeParse({
    name: formData.get('name'),
    original: formData.get('original'),
    notes: formData.get('notes')
  })

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }

  const original = toMinor(parsed.data.original)

  if (original <= 0) return { ok: false, error: 'El monto debe ser mayor a cero' }

  const db = getDb()

  await db.run('UPDATE debts SET name = ?, original_amount_minor = ?, notes = ? WHERE id = ?', [
    parsed.data.name,
    original,
    parsed.data.notes || null,
    id
  ])
  revalidatePath('/debts')
  revalidatePath(`/debts/${id}`)
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function deleteDebt(formData: FormData): Promise<ActionResult> {
  await requireSession()

  const id = String(formData.get('id') ?? '')
  const db = getDb()

  // payments cascade via ON DELETE CASCADE
  await db.run('DELETE FROM debts WHERE id = ?', [id])
  revalidatePath('/debts')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function addPayment(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession()

  const parsed = paymentSchema.safeParse({
    debtId: formData.get('debtId'),
    amount: formData.get('amount'),
    date: formData.get('date'),
    note: formData.get('note')
  })

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }

  const amount = toMinor(parsed.data.amount)

  if (amount <= 0) return { ok: false, error: 'El monto debe ser mayor a cero' }

  const db = getDb()

  await db.run('INSERT INTO payments (id, debt_id, amount_minor, paid_at, note) VALUES (?, ?, ?, ?, ?)', [
    randomId('pay'),
    parsed.data.debtId,
    amount,
    parsed.data.date,
    parsed.data.note || null
  ])
  revalidatePath(`/debts/${parsed.data.debtId}`)
  revalidatePath('/debts')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function deletePayment(formData: FormData): Promise<ActionResult> {
  await requireSession()

  const id = String(formData.get('id') ?? '')
  const debtId = String(formData.get('debtId') ?? '')
  const db = getDb()

  await db.run('DELETE FROM payments WHERE id = ?', [id])
  revalidatePath(debtId ? `/debts/${debtId}` : '/debts')
  revalidatePath('/debts')
  revalidatePath('/dashboard')

  return { ok: true }
}
