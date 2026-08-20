'use client'

import { useMemo, useState, useTransition } from 'react'

import { ArrowLeftIcon, PlusIcon, Trash2Icon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

import type { DebtRow, PaymentRow } from '@/lib/derived'
import { getDebtView } from '@/lib/derived'
import { formatMoney } from '@/lib/money'
import { addPayment, deletePayment } from '@/server/debts'

interface DebtDetailViewProps {
  debt: DebtRow
  payments: PaymentRow[]
}

function AddPaymentDialog({
  open,
  onOpenChange,
  debtId
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  debtId: string
}) {
  const [error, setError] = useState<string | null>(null)
  const [submitting, startSubmit] = useTransition()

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
          <DialogDescription>Anotá cuánto pagaste y en qué fecha.</DialogDescription>
        </DialogHeader>
        <form action={fd => startSubmit(() => handleSubmit(fd))} className='flex flex-col gap-4'>
          <input type='hidden' name='debtId' value={debtId} />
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
      </DialogContent>
    </Dialog>
  )
}

export default function DebtDetailView({ debt, payments }: DebtDetailViewProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<PaymentRow | null>(null)

  const view = useMemo(() => getDebtView(debt, payments), [debt, payments])

  const sorted = useMemo(() => [...payments].sort((a, b) => b.paid_at.localeCompare(a.paid_at)), [payments])

  return (
    <div className='grid gap-6'>
      <a href='/debts' className='text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline'>
        <ArrowLeftIcon className='size-4' /> Volver a deudas
      </a>

      <Card className='ring-border/60 ring-1'>
        <CardContent className='flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex flex-col gap-1'>
            <div className='flex items-center gap-2'>
              <CardTitle className='text-2xl font-semibold'>{debt.name}</CardTitle>
              {!view.cleared && <Badge variant='outline'>Activa</Badge>}
              {view.cleared && <Badge className='bg-success/10 text-success'>Pagada</Badge>}
            </div>
            <CardDescription>
              Original {formatMoney(debt.original_amount_minor)} · Pagado {formatMoney(view.paid)} ·{' '}
              {Math.round(view.percentPaid * 100)}% completado
            </CardDescription>
          </div>
          <div className='flex items-center gap-4'>
            <div className='flex flex-col items-end'>
              <span className='text-muted-foreground text-sm'>Restante</span>
              <span className={`text-3xl font-semibold tabular-nums ${view.cleared ? 'text-success' : ''}`}>
                {formatMoney(view.remaining)}
              </span>
            </div>
            {!view.cleared && (
              <Button onClick={() => setAddOpen(true)}>
                <PlusIcon className='size-4' /> Registrar pago
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className='ring-border/60 ring-1'>
        <CardHeader>
          <CardTitle className='text-lg font-semibold'>Historial de pagos ({sorted.length})</CardTitle>
          <CardDescription>
            La deuda se marca como saldada automáticamente cuando el restante llega a cero
          </CardDescription>
        </CardHeader>
        <CardContent className='p-0'>
          {sorted.length === 0 ? (
            <div className='flex flex-col items-center gap-2 p-10 text-center'>
              <span className='text-3xl'>💸</span>
              <p className='font-medium'>Todavía no cargaste pagos</p>
              <p className='text-muted-foreground text-sm'>Registrá el primer pago para ver bajar el número.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Nota</TableHead>
                  <TableHead className='text-right'>Monto</TableHead>
                  <TableHead className='text-right'>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className='tabular-nums'>
                      {p.paid_at.slice(8, 10)}/{p.paid_at.slice(5, 7)}/{p.paid_at.slice(0, 4)}
                    </TableCell>
                    <TableCell className='text-muted-foreground'>{p.note || '—'}</TableCell>
                    <TableCell className='text-success text-right font-medium tabular-nums'>
                      -{formatMoney(p.amount_minor)}
                    </TableCell>
                    <TableCell className='text-right'>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label='Eliminar pago'
                        className='text-destructive hover:text-destructive'
                        onClick={() => setDeleteTarget(p)}
                      >
                        <Trash2Icon className='size-4' />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AddPaymentDialog open={addOpen} onOpenChange={setAddOpen} debtId={debt.id} />

      <Dialog open={Boolean(deleteTarget)} onOpenChange={v => !v && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar pago?</DialogTitle>
            <DialogDescription>
              El pago de {deleteTarget ? formatMoney(deleteTarget.amount_minor) : ''} del {deleteTarget?.paid_at} se va
              a borrar y el restante vuelve a subir.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <form
              action={async fd => {
                await deletePayment(fd)
                setDeleteTarget(null)
              }}
            >
              <input type='hidden' name='id' value={deleteTarget?.id} />
              <input type='hidden' name='debtId' value={debt.id} />
              <Button type='submit' variant='destructive'>
                Eliminar
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
