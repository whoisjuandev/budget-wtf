'use client'

import { useMemo, useState, useTransition } from 'react'

import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, Trash2Icon } from 'lucide-react'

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

import type { TransactionRow } from '@/lib/derived'
import { getMonthSummary } from '@/lib/derived'
import { formatMoney } from '@/lib/money'
import { createTransaction, deleteTransaction } from '@/server/transactions'

const monthNames = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]

interface SummaryViewProps {
  transactions: TransactionRow[]
}

function AddEntryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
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
          <DialogDescription>Registrá un ingreso o un egreso del mes.</DialogDescription>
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

export default function SummaryView({ transactions }: SummaryViewProps) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [addOpen, setAddOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TransactionRow | null>(null)

  const { income, expense, surplus } = useMemo(
    () => getMonthSummary(transactions, year, month),
    [transactions, year, month]
  )

  const monthTx = useMemo(
    () =>
      [...transactions]
        .filter(
          t =>
            t.recurring === 1 ||
            (t.date.slice(0, 4) === String(year) && t.date.slice(5, 7) === String(month).padStart(2, '0'))
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, year, month]
  )

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)

    setYear(d.getFullYear())
    setMonth(d.getMonth() + 1)
  }

  return (
    <div className='grid gap-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h2 className='text-xl font-semibold'>Resumen mensual</h2>
          <p className='text-muted-foreground text-sm'>
            Ingresos vs egresos para saber cuánto te queda para atacar las deudas
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <PlusIcon className='size-4' /> Nuevo movimiento
        </Button>
      </div>

      <div className='flex items-center justify-between sm:justify-start sm:gap-4'>
        <Button variant='outline' size='icon' onClick={() => shift(-1)} aria-label='Mes anterior'>
          <ChevronLeftIcon className='size-4' />
        </Button>
        <span className='text-lg font-medium tabular-nums'>
          {monthNames[month - 1]} {year}
        </span>
        <Button variant='outline' size='icon' onClick={() => shift(1)} aria-label='Mes siguiente'>
          <ChevronRightIcon className='size-4' />
        </Button>
        {(year !== now.getFullYear() || month !== now.getMonth() + 1) && (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => {
              setYear(now.getFullYear())
              setMonth(now.getMonth() + 1)
            }}
          >
            Hoy
          </Button>
        )}
      </div>

      <div className='grid grid-cols-1 gap-6 sm:grid-cols-3'>
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardDescription>Ingresos</CardDescription>
            <CardTitle className='text-success text-2xl tabular-nums'>{formatMoney(income)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardDescription>Egresos</CardDescription>
            <CardTitle className='text-destructive text-2xl tabular-nums'>{formatMoney(expense)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className={`ring-1 ${surplus >= 0 ? 'ring-success/40' : 'ring-destructive/40'}`}>
          <CardHeader>
            <CardDescription>Superávit / déficit del mes</CardDescription>
            <CardTitle className={`text-2xl tabular-nums ${surplus >= 0 ? 'text-success' : 'text-destructive'}`}>
              {formatMoney(surplus)}
            </CardTitle>
          </CardHeader>
          <CardContent className='pt-0'>
            <p className={`text-sm ${surplus >= 0 ? 'text-muted-foreground' : 'text-destructive'}`}>
              {surplus >= 0
                ? 'Plata disponible para pagar deudas este mes.'
                : 'El mes cierra en rojo: cuidado, se está gastando más de lo que entra.'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className='ring-border/60 ring-1'>
        <CardHeader className='flex flex-row items-center justify-between'>
          <div className='flex flex-col gap-1'>
            <CardTitle className='text-lg font-semibold'>Movimientos</CardTitle>
            <CardDescription>Los recurrentes se cuentan en todos los meses</CardDescription>
          </div>
          <div className='flex gap-2'>
            <Badge className='bg-success/10 text-success'>Ingreso</Badge>
            <Badge className='bg-destructive/10 text-destructive'>Egreso</Badge>
          </div>
        </CardHeader>
        <CardContent className='p-0'>
          {monthTx.length === 0 ? (
            <div className='flex flex-col items-center gap-2 p-10 text-center'>
              <span className='text-3xl'>📊</span>
              <p className='font-medium'>No hay movimientos para este mes</p>
              <p className='text-muted-foreground text-sm'>Cargá ingresos y egresos fijos o variables.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className='text-right'>Monto</TableHead>
                  <TableHead className='text-right'>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthTx.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className='tabular-nums'>
                      {t.date.slice(8, 10)}/{t.date.slice(5, 7)}/{t.date.slice(0, 4)}
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-col'>
                        <span className='font-medium'>{t.description}</span>
                        {t.recurring === 1 && <span className='text-muted-foreground text-xs'>Recurrente</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={t.kind === 'income' ? 'default' : 'outline'}>
                        {t.kind === 'income' ? 'Ingreso' : 'Egreso'}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium tabular-nums ${
                        t.kind === 'income' ? 'text-success' : 'text-destructive'
                      }`}
                    >
                      {t.kind === 'income' ? '+' : '-'}
                      {formatMoney(t.amount_minor)}
                    </TableCell>
                    <TableCell className='text-right'>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label='Eliminar movimiento'
                        className='text-destructive hover:text-destructive'
                        onClick={() => setDeleteTarget(t)}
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

      <AddEntryDialog open={addOpen} onOpenChange={setAddOpen} />

      <Dialog open={Boolean(deleteTarget)} onOpenChange={v => !v && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar movimiento?</DialogTitle>
            <DialogDescription>
              Vas a borrar &quot;{deleteTarget?.description}&quot; de{' '}
              {deleteTarget ? formatMoney(deleteTarget.amount_minor) : ''}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <form
              action={async fd => {
                await deleteTransaction(fd)
                setDeleteTarget(null)
              }}
            >
              <input type='hidden' name='id' value={deleteTarget?.id} />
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
