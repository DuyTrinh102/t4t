import { describe, it, expect } from 'vitest'
import { formatVND, parseVND } from './money'

const norm = (s: string) => s.replace(/\s/g, ' ')

describe('formatVND', () => {
  it('định dạng số nguyên đồng theo kiểu VN', () => {
    expect(norm(formatVND(85000))).toBe('85.000 ₫')
    expect(norm(formatVND(12000000))).toBe('12.000.000 ₫')
    expect(norm(formatVND(0))).toBe('0 ₫')
  })
})

describe('parseVND', () => {
  it('bỏ ký tự không phải số và trả về số nguyên', () => {
    expect(parseVND('85.000 ₫')).toBe(85000)
    expect(parseVND('1.000.000')).toBe(1000000)
    expect(parseVND('  250000  ')).toBe(250000)
  })
  it('ném lỗi khi không có chữ số', () => {
    expect(() => parseVND('abc')).toThrow()
    expect(() => parseVND('')).toThrow()
    expect(() => parseVND('-')).toThrow()
  })
})
