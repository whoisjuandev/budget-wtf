'use client'

import { useMemo, useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { DebtRow } from '@/lib/derived'
import { addPayment } from '@/server/debts'

interface AddPaymentDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void

  /** Debts to choose from (active ones are used). */
  debts: DebtRow[]

  /** When set, the pay-target is fixed to that debt (no selector). */
  defaultDebtId?: string
}

/**
 * Shared dialog to register a debt payment. From the dashboard the user picks
 * the debt; from a debt's detail page the target is fixed.
 */
export function AddPaymentDialog({ open, onOpenChange, debts, defaultDebtId }: AddPaymentDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const [submitting, startSubmit] = useTransition()

  const activeDebts = useMemo(() => debts.filter(d => d.original_amount_minor > 0), [debts])
  const fixed = defaultDebtId ? activeDebts.find(d => d.id === defaultDebtId) : undefined

  const hasChoice = !fixed && activeDebts.length > 1
  const firstId = activeDebts[0]?.id

  async function handleSubmit(formData: FormData) {
    const res = await addPayment(null, formData)

    if (res.ok) {
      setError(null)
      onOpenChange(false)
    } else {
      setError(res.error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar pago</DialogTitle>
          <DialogDescription>Anotá cuánto pagaste y a qué deuda.</DialogDescription>
        </DialogHeader>
        {activeDebts.length === 0 ? (
          <p className='text-muted-foreground text-sm'>
            No tenés deudas activas para pagar. Cargá una en la sección Deudas.
          </p>
        ) : (
          <form action={fd => startSubmit(() => handleSubmit(fd))} className='flex flex-col gap-4'>
            {fixed ? (
              <input type='hidden' name='debtId' value={fixed.id} />
            ) : (
              <div className='flex flex-col gap-2'>
                <Label htmlFor='debt'>Deuda</Label>
                {hasChoice ? (
                  <select
                    id='debt'
                    name='debtId'
                    defaultValue={firstId}
                    className='border-border bg-background h-9 w-full rounded-md border px-3 text-sm'
                  >
                    {activeDebts.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input type='hidden' name='debtId' value={firstId} />
                    <span id='debt' className='text-sm font-medium'>
                      {activeDebts[0]?.name}
                    </span>
                  </>
                )}
              </div>
            )}
            <div className='flex flex-col gap-2'>
              <Label htmlFor='amount'>Monto ($)</Label>
              <Input id='amount' name='amount' type='number' step='0.01' min='0' placeholder='0,00' required />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='date'>Fecha</Label>
              <Input id='date' name='date' type='date' defaultValue={new Date().toISOString().slice(0, 10)} required />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='note'>Nota (opcional)</Label>
              <Input id='note' name='note' placeholder='Ej: transferencia, efectivo' />
            </div>
            {error && <p className='text-destructive text-sm'>{error}</p>}
            <DialogFooter>
              <Button type='submit' disabled={submitting}>
                Registrar pago
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
