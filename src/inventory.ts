import { cents, type Line } from './orders.ts'

export function createInventory(lines: Line[]) {
  const groups = new Map<number, Line[]>()
  // Pop equal-priced rows in their original input order.
  for (const line of lines.toReversed()) {
    const price = cents(line.price)
    const group = groups.get(price)
    if (group) group.push(line)
    else groups.set(price, [line])
  }
  const prices = [...groups.keys()].sort((a, b) => b - a)
  return { groups, prices }
}

export type Inventory = ReturnType<typeof createInventory>

// Take the largest or smallest available prices, respecting multiplicities.
export function bound(
  { groups, prices }: Inventory,
  start: number,
  count: number,
  largest: boolean,
) {
  let total = 0
  for (
    let i = largest ? start : prices.length - 1;
    i >= start && i < prices.length;
    i += largest ? 1 : -1
  ) {
    const price = prices[i]
    const take = Math.min(count, groups.get(price)!.length)
    total += take * price
    count -= take
    if (!count) return total
  }
  return largest ? -Infinity : Infinity
}
