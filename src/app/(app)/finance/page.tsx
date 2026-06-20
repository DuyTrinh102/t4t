import { redirect } from 'next/navigation'
import { auth, signOut } from '@/core/auth'
import { listAllTransactionsForApp } from '@/modules/finance/queries'
import { addTransactionAction } from '@/modules/finance/actions'
import { FinanceApp } from '@/modules/finance/ui/finance-app'

export default async function FinancePage() {
  const session = await auth()
  const householdId = session?.user?.householdId
  if (!householdId) redirect('/login')

  const tx = await listAllTransactionsForApp(householdId)
  const userName = session.user?.name ?? 'bạn'

  async function signOutAction() {
    'use server'
    await signOut({ redirectTo: '/login' })
  }

  return (
    <FinanceApp
      tx={tx}
      userName={userName}
      addAction={addTransactionAction}
      signOutAction={signOutAction}
    />
  )
}
