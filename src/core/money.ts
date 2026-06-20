const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export function formatVND(amount: number): string {
  return vnd.format(amount)
}

export function parseVND(input: string): number {
  const digits = input.replace(/\D/g, '')
  if (digits === '') {
    throw new Error(`Số tiền không hợp lệ: "${input}"`)
  }
  return parseInt(digits, 10)
}

export function fmtPlain(n: number): string {
  return Math.round(n).toLocaleString('vi-VN')
}

export function fmtTr(n: number): string {
  if (n >= 1_000_000) {
    return (Math.round(n / 100_000) / 10).toString().replace('.', ',') + ' tr'
  }
  return Math.round(n / 1000) + 'k'
}
