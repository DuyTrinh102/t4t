import Link from 'next/link'
import { registerAction } from './actions'

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Tạo tài khoản gia đình</h1>
      <form action={registerAction} className="flex flex-col gap-3">
        <input name="name" placeholder="Tên của bạn" required className="rounded border p-2" />
        <input name="email" type="email" placeholder="Email" required className="rounded border p-2" />
        <input name="password" type="password" placeholder="Mật khẩu (≥ 6 ký tự)" required className="rounded border p-2" />
        <input name="householdName" placeholder="Tên gia đình (tuỳ chọn)" className="rounded border p-2" />
        <button type="submit" className="rounded bg-blue-600 p-2 font-medium text-white">Đăng ký</button>
      </form>
      <p className="text-sm">
        Đã có tài khoản? <Link href="/login" className="text-blue-600 underline">Đăng nhập</Link>
      </p>
    </main>
  )
}
