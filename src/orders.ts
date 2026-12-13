export type Header = { id: number; total_price: number; total_lines: number }
export type Line = { description: string; price: number }
export type Match = Header & { order_lines: Line[] }

export function cents(price: number): number {
  const value = Math.round(price * 100)
  if (!Number.isSafeInteger(value) || value <= 0 || value / 100 !== price) {
    throw new RangeError('Expected a positive amount with at most two decimals')
  }
  return value
}
