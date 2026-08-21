'use client'

import { useMemo, useState, useTransition } from 'react'

import { PencilIcon, PlusIcon, Trash2Icon, TrendingDownIcon } from 'lucide-react'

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
import { getDebtView, getTotals } from '@/lib/derived'
import { formatMoney } from '@/lib/money'
import { createDebt, deleteDebt, updateDebt } from '@/server/debts'

interface DebtsViewProps {
  debts: DebtRow[]
  payments: PaymentRow[]
}

function DebtFormDialog({
  open,
  onOpenChange,
  debt
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  debt?: DebtRow | null
}) {
  const [error, setError] = useState<string | null>(null)
  const [submitting, startSubmit] = useTransition()

  async function handleSubmit(formData: FormData) {
    const action = debt ? updateDebt : createDebt
    const res = await action(null, formData)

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
          <DialogTitle>{debt ? 'Editar deuda' : 'Nueva deuda'}</DialogTitle>
          <DialogDescription>
            {debt ? 'Actualizá el nombre y el monto original.' : 'Cargá una deuda para empezar a seguirla.'}
          </DialogDescription>
        </DialogHeader>
        <form action={fd => startSubmit(() => handleSubmit(fd))} className='flex flex-col gap-4'>
          {debt && <input type='hidden' name='id' value={debt.id} />}
          <div className='flex flex-col gap-2'>
            <Label htmlFor='name'>Nombre / acreedor</Label>
            <Input id='name' name='name' defaultValue={debt?.name} placeholder='Ej: Tarjeta Visa' required />
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='original'>Monto original ($)</Label>
            <Input
              id='original'
              name='original'
              type='number'
              step='0.01'
              min='0'
              defaultValue={debt ? (debt.original_amount_minor / 100).toString() : undefined}
              placeholder='0,00'
              required
            />
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='notes'>Notas (opcional)</Label>
            <Input id='notes' name='notes' defaultValue={debt?.notes ?? ''} placeholder='Ej: cuotas restantes' />
          </div>
          {error && <p className='text-destructive text-sm'>{error}</p>}
          <DialogFooter>
            <Button type='submit' disabled={submitting}>
              {debt ? 'Guardar' : 'Crear deuda'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function DebtsView({ debts, payments }: DebtsViewProps) {
  const [createOpen, setCreateOpen] = useState(false)
  const [editDebt, setEditDebt] = useState<DebtRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DebtRow | null>(null)
  const [isDeleting, startDelete] = useTransition()

  const views = useMemo(
    () =>
      debts.map(d =>
        getDebtView(
          d,
          payments.filter(p => p.debt_id === d.id)
        )
      ),
    [debts, payments]
  )

  const active = views.filter(v => !v.cleared).sort((a, b) => b.remaining - a.remaining)
  const cleared = views.filter(v => v.cleared)
  const { totalRemaining, totalOriginal } = getTotals(views)

  return (
    <div className='grid gap-6'>
      <Card className='ring-border/60 ring-1'>
        <CardContent className='flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-3'>
            <div className='bg-primary/10 text-primary flex size-10 items-center justify-center rounded-md'>
              <TrendingDownIcon className='size-5' />
            </div>
            <div className='flex flex-col'>
              <span className='text-muted-foreground text-sm'>Deuda total restante</span>
              <span className='text-3xl font-semibold tabular-nums'>{formatMoney(totalRemaining)}</span>
            </div>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <PlusIcon className='size-4' /> Nueva deuda
          </Button>
        </CardContent>
      </Card>

      <Card className='ring-border/60 ring-1'>
        <CardHeader className='flex flex-row items-center justify-between'>
          <div className='flex flex-col gap-1'>
            <CardTitle className='text-lg font-semibold'>Deudas activas ({active.length})</CardTitle>
            <CardDescription>
              Sin orden fijo: pagás lo que corresponda y la app te muestra el progreso total
            </CardDescription>
          </div>
          <Badge variant='outline'>Total {formatMoney(totalOriginal)}</Badge>
        </CardHeader>
        <CardContent className='p-0'>
          {active.length === 0 ? (
            <div className='flex flex-col items-center gap-2 p-10 text-center'>
              <span className='text-3xl'>🎉</span>
              <p className='font-medium'>No tenés deudas activas</p>
              <p className='text-muted-foreground text-sm'>
                Cargá una nueva deuda o recorré tus deudas saldadas más abajo.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deuda</TableHead>
                  <TableHead className='text-right'>Original</TableHead>
                  <TableHead className='text-right'>Pagado</TableHead>
                  <TableHead className='text-right'>Restante</TableHead>
                  <TableHead className='text-right'>Progreso</TableHead>
                  <TableHead className='text-right'>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {active.map(v => (
                  <TableRow key={v.debt.id}>
                    <TableCell>
                      <a href={`/debts/${v.debt.id}`} className='font-medium hover:underline'>
                        {v.debt.name}
                      </a>
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatMoney(v.debt.original_amount_minor)}
                    </TableCell>
                    <TableCell className='text-success text-right tabular-nums'>{formatMoney(v.paid)}</TableCell>
                    <TableCell className='text-right font-medium tabular-nums'>{formatMoney(v.remaining)}</TableCell>
                    <TableCell className='text-right'>
                      <span className='text-muted-foreground text-sm tabular-nums'>
                        {Math.round(v.percentPaid * 100)}%
                      </span>
                    </TableCell>
                    <TableCell className='text-right'>
                      <div className='flex justify-end gap-1'>
                        <Button
                          variant='ghost'
                          size='icon'
                          aria-label={`Editar ${v.debt.name}`}
                          onClick={() => setEditDebt(v.debt)}
                        >
                          <PencilIcon className='size-4' />
                        </Button>
                        <Button
                          variant='ghost'
                          size='icon'
                          aria-label={`Eliminar ${v.debt.name}`}
                          className='text-destructive hover:text-destructive'
                          onClick={() => setDeleteTarget(v.debt)}
                        >
                          <Trash2Icon className='size-4' />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {cleared.length > 0 && (
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardTitle className='text-lg font-semibold'>Saldadas ({cleared.length})</CardTitle>
            <CardDescription>Estas ya están en cero. ¡Buen laburo!</CardDescription>
          </CardHeader>
          <CardContent className='p-0'>
            <Table>
              <TableBody>
                {cleared.map(v => (
                  <TableRow key={v.debt.id}>
                    <TableCell>
                      <a href={`/debts/${v.debt.id}`} className='font-medium hover:underline'>
                        {v.debt.name}
                      </a>
                    </TableCell>
                    <TableCell className='text-right'>
                      <Badge className='bg-success/10 text-success'>Pagada</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <DebtFormDialog key='create' open={createOpen} onOpenChange={setCreateOpen} />
      <DebtFormDialog
        key={editDebt?.id ?? 'edit'}
        open={Boolean(editDebt)}
        onOpenChange={v => !v && setEditDebt(null)}
        debt={editDebt}
      />

      <Dialog open={Boolean(deleteTarget)} onOpenChange={v => !v && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar deuda?</DialogTitle>
            <DialogDescription>
              Vas a borrar &quot;{deleteTarget?.name}&quot; con todos sus pagos. Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <form
              action={async fd => {
                startDelete(async () => {
                  await deleteDebt(fd)
                  setDeleteTarget(null)
                })
              }}
            >
              <input type='hidden' name='id' value={deleteTarget?.id} />
              <Button type='submit' variant='destructive' disabled={isDeleting}>
                Eliminar
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
