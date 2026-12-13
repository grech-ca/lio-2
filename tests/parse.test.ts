import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { parseOrders } from '../src/parse.ts'

test('reads the original challenge files as typed records', () => {
  const { headers, lines } = parseOrders(
    readFileSync('data/order_headers.csv', 'utf8'),
    readFileSync('data/order_lines.csv', 'utf8'),
  )
  expect(headers).toHaveLength(5)
  expect(lines).toHaveLength(13)
  expect(headers[1]).toEqual({ id: 2, total_price: 85.85, total_lines: 2 })
  expect(lines[0]).toEqual({
    description: 'Organized context-sensitive matrix',
    price: 32.84,
  })
})

const header = 'id,total_price,total_lines\n1,20,1'

test('preserves commas in quoted descriptions', () => {
  expect(parseOrders(header, 'description,price\n"Paper, A4",20').lines).toEqual([
    { description: 'Paper, A4', price: 20 },
  ])
})

test('rejects invalid prices', () => {
  expect(() => parseOrders(header, 'description,price\nPaper,abc')).toThrow(
    'Invalid price',
  )
})
