import { requireSession } from '@/lib/auth'
import { listDebts, listTransactions } from '@/lib/data'
import DashboardView from '@/views/dashboard'

export default async function DashboardPage() {
  await requireSession()
  const [{ debts, payments }, transactions] = await Promise.all([listDebts(), listTransactions()])

  return <DashboardView debts={debts} payments={payments} transactions={transactions} />
}
