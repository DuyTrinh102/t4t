import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth, signOut } from '@/core/auth'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="flex items-center justify-between border-b p-4">
        <span className="font-semibold">Gia đình</span>
        <form
          action={async () => {
            'use server'
            await signOut({ redirectTo: '/login' })
          }}
        >
          <button className="text-sm text-gray-500">Đăng xuất</button>
        </form>
      </header>

      <div className="pb-20">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-2xl border-t bg-white text-center text-xs">
        <Link href="/finance" className="flex-1 py-3 text-blue-600">Tổng quan</Link>
        <Link href="/finance/transactions/new" className="flex-1 py-3 text-gray-500">Thêm</Link>
      </nav>
    </div>
  )
}
