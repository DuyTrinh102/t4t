import { describe, it, expect } from 'vitest'
import { formatVND, parseVND, fmtPlain, fmtTr } from './money'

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

describe('fmtPlain', () => {
  it('formats number with vi-VN locale (no currency symbol)', () => {
    expect(fmtPlain(85000)).toBe('85.000')
    expect(fmtPlain(9200000)).toBe('9.200.000')
    expect(fmtPlain(0)).toBe('0')
  })
})

describe('fmtTr', () => {
  it('formats millions with comma-decimal and tr suffix', () => {
    expect(fmtTr(9_200_000)).toBe('9,2 tr')
    expect(fmtTr(25_000_000)).toBe('25 tr')
  })
  it('formats sub-million with k suffix', () => {
    expect(fmtTr(65000)).toBe('65k')
    expect(fmtTr(900000)).toBe('900k')
  })
})
