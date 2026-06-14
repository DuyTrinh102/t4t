import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from './password'

describe('password', () => {
  it('verify đúng với mật khẩu khớp và sai khi không khớp', async () => {
    const hash = await hashPassword('matkhau123')
    expect(hash).not.toBe('matkhau123')
    expect(await verifyPassword('matkhau123', hash)).toBe(true)
    expect(await verifyPassword('sai', hash)).toBe(false)
  })
})
