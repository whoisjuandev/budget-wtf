import { notFound } from 'next/navigation'

import { requireSession } from '@/lib/auth'
import { getDebtDetail } from '@/lib/data'
import DebtDetailView from '@/views/debts/debt-detail'

interface Props {
  params: Promise<{ id: string }>
}

export default async function DebtDetailPage({ params }: Props) {
  await requireSession()
  const { id } = await params
  const detail = await getDebtDetail(id)

  if (!detail) notFound()

  return <DebtDetailView debt={detail.debt} payments={detail.payments} />
}
