'use client'

import { useState, useTransition } from 'react'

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

import { createTransaction } from '@/server/transactions'

/**
 * Shared dialog to create an income/expense entry. Used from the dashboard
 * and the monthly summary.
 */
export function AddEntryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [error, setError] = useState<string | null>(null)
  const [submitting, startSubmit] = useTransition()

  async function handleSubmit(formData: FormData) {
    const res = await createTransaction(null, formData)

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
          <DialogTitle>Nuevo movimiento</DialogTitle>
          <DialogDescription>Registrá un ingreso o un egreso.</DialogDescription>
        </DialogHeader>
        <form action={fd => startSubmit(() => handleSubmit(fd))} className='flex flex-col gap-4'>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='type'>Tipo</Label>
            <select
              id='type'
              name='kind'
              defaultValue='expense'
              className='border-border bg-background h-9 w-full rounded-md border px-3 text-sm'
            >
              <option value='expense'>Egreso</option>
              <option value='income'>Ingreso</option>
            </select>
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='description'>Descripción</Label>
            <Input id='description' name='description' placeholder='Ej: Alquiler, Sueldo, Freelance' required />
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='amount'>Monto ($)</Label>
            <Input id='amount' name='amount' type='number' step='0.01' min='0' placeholder='0,00' required />
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='date'>Fecha</Label>
            <Input id='date' name='date' type='date' defaultValue={new Date().toISOString().slice(0, 10)} required />
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='category'>Categoría</Label>
            <select
              id='category'
              name='category'
              defaultValue='variable'
              className='border-border bg-background h-9 w-full rounded-md border px-3 text-sm'
            >
              <option value='variable'>Variable</option>
              <option value='fixed'>Fijo</option>
              <option value='occasional'>Ocasional</option>
            </select>
          </div>
          <label className='flex items-center gap-2 text-sm'>
            <input type='checkbox' name='recurring' className='size-4' />
            Es recurrente (se cuenta todos los meses, ej. alquiler o sueldo fijo)
          </label>
          {error && <p className='text-destructive text-sm'>{error}</p>}
          <DialogFooter>
            <Button type='submit' disabled={submitting}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
