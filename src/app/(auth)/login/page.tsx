import Link from 'next/link'
import { loginAction } from './actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>
}) {
  const { registered } = await searchParams
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Đăng nhập</h1>
      {registered ? (
        <p className="rounded bg-green-100 p-2 text-sm text-green-800">
          Đăng ký thành công, mời bạn đăng nhập.
        </p>
      ) : null}
      <form action={loginAction} className="flex flex-col gap-3">
        <input name="email" type="email" placeholder="Email" required className="rounded border p-2" />
        <input name="password" type="password" placeholder="Mật khẩu" required className="rounded border p-2" />
        <button type="submit" className="rounded bg-blue-600 p-2 font-medium text-white">Đăng nhập</button>
      </form>
      <p className="text-sm">
        Chưa có tài khoản? <Link href="/register" className="text-blue-600 underline">Đăng ký</Link>
      </p>
    </main>
  )
}
