import { requireSession } from '@/lib/auth'
import { listTransactions } from '@/lib/data'
import SummaryView from '@/views/summary'

export default async function SummaryPage() {
  await requireSession()
  const transactions = await listTransactions()

  return <SummaryView transactions={transactions} />
}
