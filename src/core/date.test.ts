import { describe, it, expect } from 'vitest'
import { monthRange } from './date'

describe('monthRange', () => {
  it('trả về đầu và cuối tháng chứa ngày cho trước', () => {
    const { start, end } = monthRange(new Date('2026-06-14T10:00:00Z'))
    expect(start.toISOString()).toBe('2026-06-01T00:00:00.000Z')
    expect(end.toISOString()).toBe('2026-06-30T23:59:59.999Z')
  })
})
