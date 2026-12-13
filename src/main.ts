import { readFileSync } from 'node:fs'
import { matchOrders } from './match.ts'
import { parseOrders } from './parse.ts'

try {
  const timeoutMs = Number(process.env.TIMEOUT_MS ?? Infinity)
  if (!(timeoutMs > 0)) throw new Error('TIMEOUT_MS must be positive')

  const { headers, lines } = parseOrders(
    readFileSync(new URL('../data/order_headers.csv', import.meta.url), 'utf8'),
    readFileSync(new URL('../data/order_lines.csv', import.meta.url), 'utf8'),
  )

  const matches = matchOrders(headers, lines, timeoutMs)
  if (!matches) throw new Error('No complete assignment exists.')

  console.log(JSON.stringify(matches, null, 2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
