import { redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/core/auth'
import { monthlyTotals, listRecentTransactions } from '@/modules/finance/queries'
import { monthRange } from '@/core/date'
import { formatVND } from '@/core/money'

export default async function FinanceDashboard() {
  const session = await auth()
  const householdId = session?.user?.householdId
  if (!householdId) redirect('/login')

  const now = new Date()
  const { start, end } = monthRange(now)
  const [totals, recent] = await Promise.all([
    monthlyTotals(householdId, start, end),
    listRecentTransactions(householdId, 30),
  ])

  return (
    <main className="flex flex-col gap-4 p-4">
      <section className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
        <div>
          <div className="text-xs text-gray-500">Số dư tháng {now.getMonth() + 1}</div>
          <div className="text-2xl font-bold">{formatVND(totals.balance)}</div>
        </div>
        <div className="text-right text-sm">
          <div className="text-green-600">Thu {formatVND(totals.income)}</div>
          <div className="text-red-500">Chi {formatVND(totals.expense)}</div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">Giao dịch gần đây</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-gray-400">
            Chưa có giao dịch.{' '}
            <Link href="/finance/transactions/new" className="text-blue-600 underline">
              Thêm giao dịch đầu tiên
            </Link>
          </p>
        ) : (
          <ul className="divide-y">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
                  {t.categoryIcon ?? '💸'}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm">{t.note || t.categoryName || 'Giao dịch'}</span>
                  <span className="text-xs text-gray-400">
                    {t.paidByName} · {t.categoryName ?? 'Khác'}
                  </span>
                </span>
                <span
                  className={`ml-auto font-semibold ${
                    t.type === 'income' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {t.type === 'income' ? '+' : '-'}
                  {formatVND(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
