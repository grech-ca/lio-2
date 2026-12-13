import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { matchOrders } from '../src/match.ts'
import type { Header, Line } from '../src/orders.ts'
import { parseOrders } from '../src/parse.ts'

function lines(...prices: number[]) {
  return prices.map((price, i) => ({ price, description: String(i) }))
}

function pairs(...totals: number[]) {
  return totals.map((total_price, id) => ({ id, total_price, total_lines: 2 }))
}

function checkAssignment(headers: Header[], input: Line[]) {
  const available = new Set(input)
  const result = matchOrders(headers, input)
  expect(result).toHaveLength(headers.length)
  for (const [i, match] of result!.entries()) {
    expect(match).toMatchObject(headers[i])
    expect(match.order_lines).toHaveLength(match.total_lines)
    let total = 0
    for (const line of match.order_lines) {
      expect(available.delete(line)).toBe(true)
      total += Math.round(line.price * 100)
    }
    expect(total).toBe(Math.round(match.total_price * 100))
  }
}

test('matches every original CSV header in input order without reusing rows', () => {
  const { headers, lines } = parseOrders(
    readFileSync('data/order_headers.csv', 'utf8'),
    readFileSync('data/order_lines.csv', 'utf8'),
  )
  checkAssignment(headers, lines)
})

test('retries the first pair to leave 3 + 1 available', () => {
  const input = lines(1, 2, 3, 4, 5, 6)
  const headers = pairs(7, 4, 10)
  checkAssignment(headers, input)
  expect(
    matchOrders(headers, input)?.[0].order_lines.map((line) => line.price),
  ).toEqual([5, 2])
})

test('equal prices are distinct rows and spare lines are allowed', () => {
  checkAssignment(pairs(100, 200), lines(50, 50, 150, 50, 999))
  checkAssignment(pairs(0.3), lines(0.1, 0.2))
})

test('rejects conflicting orders even when overall totals match', () => {
  expect(matchOrders(pairs(4, 4, 13), lines(1, 2, 3, 4, 5, 6))).toBeNull()
  expect(matchOrders(pairs(4, 4), lines(1, 2, 3, 5))).toBeNull()
  expect(matchOrders(pairs(10), lines(5))).toBeNull()
})

test('matches all supported order sizes with shuffled prices', () => {
  const prices = [7, 3, 10, 4, 1, 8, 6, 9, 2, 5]

  for (let count = 1; count <= 10; count++) {
    const total = (count * (count + 1)) / 2
    const header = { id: 1, total_price: total, total_lines: count }
    checkAssignment([header], lines(...prices.filter((price) => price <= count)))
  }
})

test('a search timeout does not imply the assignment is impossible', () => {
  expect(() => matchOrders(pairs(3), lines(1, 2), 0)).toThrow('timed out')
})

test('returns 6 and 1 when the next order needs three items totaling 8', () => {
  const headers = [...pairs(7), { id: 1, total_price: 8, total_lines: 3 }]
  const input = lines(1, 2, 3, 4, 5, 6)
  const result = matchOrders(headers, input)
  expect(result?.map((m) => m.order_lines.map((line) => line.price))).toEqual([
    [5, 2],
    [4, 3, 1],
  ])
})

test('single items are reserved before trying pairs', () => {
  const headers = [...pairs(6), { id: 1, total_price: 3, total_lines: 1 }]
  checkAssignment(headers, lines(3, 3, 3))
  expect(matchOrders(headers, lines(3, 3, 2, 5))).toBeNull()
})

test('repeated pair totals share prices but never consume a row twice', () => {
  checkAssignment(pairs(6, 6, 6), lines(1, 2, 3, 3, 4, 5))
  expect(matchOrders(pairs(6, 6), lines(1, 5, 3, 4))).toBeNull()
})
