import { parse } from 'csv-parse/sync'
import type { Header, Line } from './orders.ts'

function rows(csv: string, columns: string[]): string[][] {
  const records: string[][] = parse(csv, { bom: true, skip_empty_lines: true })
  const first = records.shift()
  if (
    first?.length !== columns.length ||
    columns.some((name, i) => first[i] !== name)
  ) {
    throw new Error('Expected CSV columns ' + columns.join(','))
  }
  return records
}

function price(value: string) {
  if (
    !/^\d+(\.\d{1,2})?$/.test(value) ||
    Number(value) <= 0 ||
    !Number.isFinite(Number(value))
  ) {
    throw new Error('Invalid price ' + value)
  }
  return Number(value)
}

export function parseOrders(headerCsv: string, lineCsv: string) {
  const headers: Header[] = rows(headerCsv, ['id', 'total_price', 'total_lines']).map(
    ([id, total, count]) => {
      if (
        !/^\d+$/.test(id) ||
        !Number.isSafeInteger(Number(id)) ||
        !/^([1-9]|10)$/.test(count)
      ) {
        throw new Error('Invalid order ID or line count for order ' + id)
      }
      return { id: Number(id), total_price: price(total), total_lines: Number(count) }
    },
  )
  const lines: Line[] = rows(lineCsv, ['description', 'price']).map(
    ([description, amount]) => ({ description, price: price(amount) }),
  )
  return { headers, lines }
}
