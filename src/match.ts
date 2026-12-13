import { bound, createInventory } from './inventory.ts'
import { cents, type Header, type Line, type Match } from './orders.ts'

export function matchOrders(
  headers: Header[],
  lines: Line[],
  timeoutMs = Infinity,
): Match[] | null {
  const deadline = Date.now() + timeoutMs
  const inventory = createInventory(lines)
  const orders = headers.map((header, index) => {
    const count = header.total_lines
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      throw new RangeError('Expected 1 to 10 lines per order')
    }

    const target = cents(header.total_price)

    // Singles and pairs first. Then try totals near either price limit first.
    if (count <= 2) return { header, index, target, priority: count }

    const slack = Math.min(
      target - bound(inventory, 0, count, false),
      bound(inventory, 0, count, true) - target,
    )
    return { header, index, target, priority: 3 + Math.max(0, slack) }
  })

  const needed = orders.reduce((sum, order) => sum + order.header.total_lines, 0)
  if (needed > lines.length) return null
  if (needed === lines.length) {
    const total = lines.reduce((sum, line) => sum + BigInt(cents(line.price)), 0n)
    if (orders.reduce((sum, order) => sum + BigInt(order.target), 0n) !== total)
      return null
  }

  orders.sort((a, b) => a.priority - b.priority)

  const { groups, prices } = inventory
  const matches: Match[] = headers.map((header) => ({ ...header, order_lines: [] }))

  function solve(position: number): boolean {
    if (position === orders.length) return true

    const { index, target, header } = orders[position]
    const chosen = matches[index].order_lines

    function pick(remaining: number, slots: number, start: number): boolean {
      if (Date.now() >= deadline) {
        throw new Error('Search timed out before determining a complete assignment')
      }

      if (slots === 1) {
        const group = groups.get(remaining)
        if (!group?.length || remaining > prices[start]) return false

        chosen.push(group.pop()!)

        if (solve(position + 1)) return true

        group.push(chosen.pop()!)
        return false
      }

      if (
        remaining > bound(inventory, start, slots, true) ||
        remaining < bound(inventory, start, slots, false)
      )
        return false

      for (let i = start; i < prices.length; i++) {
        const price = prices[i]
        if (price * slots < remaining) break

        const group = groups.get(price)!
        if (price >= remaining || !group.length) continue

        chosen.push(group.pop()!)

        // Stay at i so a second row at the same price is still eligible.
        if (pick(remaining - price, slots - 1, i)) return true

        group.push(chosen.pop()!)
      }

      return false
    }

    return pick(target, header.total_lines, 0)
  }

  return solve(0) ? matches : null
}
