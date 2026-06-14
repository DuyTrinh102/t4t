import { redirect } from 'next/navigation'
import { auth } from '@/core/auth'
import { listCategories } from '@/modules/finance/queries'
import { createTransactionAction } from './actions'

export default async function NewTransactionPage() {
  const session = await auth()
  const householdId = session?.user?.householdId
  if (!householdId) redirect('/login')

  const cats = await listCategories(householdId)

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Thêm giao dịch</h1>
      <form action={createTransactionAction} className="flex flex-col gap-3">
        <select name="type" className="rounded border p-2" defaultValue="expense">
          <option value="expense">Chi</option>
          <option value="income">Thu</option>
        </select>

        <input name="amount" inputMode="numeric" placeholder="Số tiền (vd 85.000)" required className="rounded border p-2" />

        <select name="categoryId" className="rounded border p-2" defaultValue="">
          <option value="">— Chọn danh mục —</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name} ({c.type === 'income' ? 'thu' : 'chi'})
            </option>
          ))}
        </select>

        <input name="note" placeholder="Ghi chú" className="rounded border p-2" />
        <input name="occurredAt" type="date" className="rounded border p-2" />

        <button type="submit" className="rounded bg-blue-600 p-2 font-medium text-white">Lưu</button>
      </form>
    </main>
  )
}
