'use client'

import { useMemo, useState } from 'react'

import { PlusIcon, WalletIcon } from 'lucide-react'
import { Line, LineChart, XAxis, YAxis, CartesianGrid } from 'recharts'

import { AddPaymentDialog } from '@/components/payments/AddPaymentDialog'
import { AddEntryDialog } from '@/components/transactions/AddEntryDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { CircularProgress } from '@/components/ui/circular-progress'
import { Progress } from '@/components/ui/progress'

import type { DebtRow, PaymentRow, TransactionRow } from '@/lib/derived'
import { getDebtView, getMonthSummary, getTotals, percentToGreen, remainingOverTime } from '@/lib/derived'
import { formatMoney, formatMoneyWhole } from '@/lib/money'

interface DashboardViewProps {
  debts: DebtRow[]
  payments: PaymentRow[]
  transactions: TransactionRow[]
}

const trendConfig = {
  remaining: { label: 'Deuda restante', color: 'var(--primary)' }
} satisfies ChartConfig

export default function DashboardView({ debts, payments, transactions }: DashboardViewProps) {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1
  const [addOpen, setAddOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)

  const { totalRemaining, totalOriginal, totalPaid } = useMemo(() => {
    const views = debts.map(d =>
      getDebtView(
        d,
        payments.filter(p => p.debt_id === d.id)
      )
    )

    return getTotals(views)
  }, [debts, payments])

  const pctToGreen = percentToGreen(totalRemaining, totalOriginal) * 100
  const isGreen = totalRemaining <= 0

  const activeCount = useMemo(() => debts.filter(d => d.original_amount_minor > 0).length, [debts])

  const clearedCount = 0 // derived below from debt views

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

  const cleared = views.filter(v => v.cleared).length

  void clearedCount

  const summary = useMemo(
    () => getMonthSummary(transactions, currentYear, currentMonth),
    [transactions, currentYear, currentMonth]
  )

  const trend = useMemo(() => {
    return remainingOverTime(debts, payments).map(p => ({
      ...p,
      label: p.date.slice(8, 10) + '/' + p.date.slice(5, 7)
    }))
  }, [debts, payments])

  return (
    <div className='grid gap-6'>
      <div className='flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h2 className='text-xl font-semibold'>Panel</h2>
          <p className='text-muted-foreground text-sm'>Tu panorama hacia el verde</p>
        </div>
        <div className='flex items-center gap-2'>
          <Button variant='outline' onClick={() => setPayOpen(true)}>
            <WalletIcon className='size-4' /> Registrar pago
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <PlusIcon className='size-4' /> Agregar movimiento
          </Button>
        </div>
      </div>

      {/* Hero: path to green */}
      <Card className='ring-border/60 overflow-hidden ring-1'>
        <CardContent className='grid gap-6 p-6 lg:grid-cols-[auto_1fr] lg:items-center'>
          <div className='flex items-center gap-6'>
            <CircularProgress
              value={pctToGreen}
              showLabel={false}
              size={140}
              strokeWidth={12}
              className='text-primary'
              gaugePrimaryColor={isGreen ? 'var(--success)' : 'var(--primary)'}
            />
            <div className='flex flex-col gap-2'>
              <span className='text-muted-foreground text-sm font-medium tracking-wide uppercase'>
                {isGreen ? '¡Deuda en cero!' : 'Camino al verde'}
              </span>
              <span className={`text-4xl font-semibold tabular-nums lg:text-5xl ${isGreen ? 'text-success' : ''}`}>
                {isGreen ? '$0' : formatMoneyWhole(totalRemaining)}
              </span>
              <span className='text-muted-foreground text-sm'>
                {isGreen
                  ? 'Llegaste a cero. El próximo paso: ahorrar.'
                  : `${Math.round(pctToGreen)}% eliminado de ${formatMoney(totalOriginal)}`}
              </span>
            </div>
          </div>

          <div className='flex w-full flex-col gap-4'>
            <div className='flex items-center gap-3'>
              <Progress value={pctToGreen} className='flex-1' />
              <span className='text-sm font-medium tabular-nums'>
                {formatMoney(totalRemaining)} / {formatMoney(totalOriginal)}
              </span>
            </div>
            <p className='text-muted-foreground max-w-2xl text-sm'>
              Vas eliminando {formatMoney(totalPaid)} de deuda. Cada pago que cargués reduce este número hasta llegar a
              verde y liberar esa cuota para empezar a ahorrar.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className='grid grid-cols-2 gap-6 lg:grid-cols-4'>
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardDescription>Deuda restante</CardDescription>
            <CardTitle className={`text-2xl tabular-nums ${isGreen ? 'text-success' : ''}`}>
              {formatMoney(totalRemaining)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardDescription>Deuda original</CardDescription>
            <CardTitle className='text-2xl tabular-nums'>{formatMoney(totalOriginal)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardDescription>Deudas activas</CardDescription>
            <CardTitle className='text-2xl tabular-nums'>{activeCount - cleared}</CardTitle>
          </CardHeader>
        </Card>
        <Card className='ring-border/60 ring-1'>
          <CardHeader>
            <CardDescription>Superávit del mes</CardDescription>
            <CardTitle
              className={`text-2xl tabular-nums ${summary.surplus >= 0 ? 'text-success' : 'text-destructive'}`}
            >
              {formatMoney(summary.surplus)}
            </CardTitle>
          </CardHeader>
          {summary.surplus < 0 && <CardDescription className='text-destructive'>El mes cierra en rojo</CardDescription>}
        </Card>
      </div>

      {/* Remaining debt over time */}
      <Card className='ring-border/60 ring-1'>
        <CardHeader className='flex flex-row items-start justify-between'>
          <div className='flex flex-col gap-1'>
            <CardTitle className='text-lg font-semibold'>Deuda restante en el tiempo</CardTitle>
            <CardDescription>Cada punto es el total que debés después de los pagos cargados</CardDescription>
          </div>
          <Badge variant={isGreen ? 'default' : 'outline'}>
            {isGreen ? 'Listo' : `${activeCount - cleared} activas`}
          </Badge>
        </CardHeader>
        <CardContent>
          <ChartContainer config={trendConfig} className='h-64 w-full'>
            <LineChart accessibilityLayer data={trend} margin={{ top: 12, right: 12, bottom: 12, left: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => formatMoneyWhole(v, false)}
                width={70}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={l => `Fecha: ${l}`} />} />
              <Line dataKey='remaining' type='monotone' stroke='var(--primary)' strokeWidth={2} dot={false} />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Green / empty state guidance */}
      {debts.length === 0 && (
        <Card className='ring-border/60 ring-1'>
          <CardContent className='flex flex-col items-center gap-2 p-10 text-center'>
            <span className='text-3xl'>🌱</span>
            <CardTitle className='text-lg'>Todavía no cargaste deudas</CardTitle>
            <CardDescription>
              Andá a la sección <b>Deudas</b> y cargá la primera. Después registrá cada pago y mirá cómo baja el número.
            </CardDescription>
          </CardContent>
        </Card>
      )}

      <AddPaymentDialog open={payOpen} onOpenChange={setPayOpen} debts={debts} />
      <AddEntryDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  )
}
