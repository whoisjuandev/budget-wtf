import { requireSession } from '@/lib/auth'
import { listDebts } from '@/lib/data'
import DebtsView from '@/views/debts'

export default async function DebtsPage() {
  await requireSession()
  const { debts, payments } = await listDebts()

  return <DebtsView debts={debts} payments={payments} />
}
