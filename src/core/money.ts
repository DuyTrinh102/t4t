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
