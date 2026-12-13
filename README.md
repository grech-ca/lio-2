# Challenge 2 — Matching order headers with order lines

This TypeScript program reads the two supplied CSV files and prints a JSON array of matched orders. Each order includes its original header and an `order_lines` array with the requested number of rows and exact total price.

## Run

Use Node.js 22.18 or later and npm. From the project directory, run

```sh
npm ci
npm start
```

To save just the JSON, run `node src/main.ts > matches.json`. The supplied files produce five orders using all 13 rows.

To try other data, replace the contents of the two files in `data/` and keep their column headers.

| File | Columns |
| --- | --- |
| `order_headers.csv` | `id,total_price,total_lines` |
| `order_lines.csv` | `description,price` |

## How it works

1. Convert prices to integer cents and group rows by price. Equal-priced rows remain distinct.
2. Start with single items and pairs. For larger orders, try totals near the cheapest or most expensive possible selection first. Those orders often have fewer choices.
3. Pick one row, subtract its price and repeat. Skip a branch if the remaining amount falls outside the range the available rows can cover. Look up the last price directly.
4. Try the next order. If it cannot be filled, restore the selected rows and try another combination.

For example, suppose the available prices are 1 through 6. The first order needs two items worth 7 and the second needs three worth 8. Choosing 6 and 1 leaves a minimum three-item sum of 9. Backtracking lets the first order take 5 and 2 instead, leaving 4, 3 and 1 for the second order.

## Assumptions and limits

- Each order has a unique numeric ID and requires 1–10 items. Prices are positive with at most two decimal places.
- A row can be used at most once. Extra rows may remain unused.
- Several assignments may fit. The solver returns the first complete one in header input order. Prices alone cannot prove which assignment was originally intended.
- If no complete assignment exists, the program writes a message to standard error and exits with status 1. It does not emit partial results.
- The search can take exponential time. Very large inputs can exhaust the JavaScript call stack. There is no default timeout. Set `TIMEOUT_MS` to limit search time in milliseconds. A timeout leaves the result unknown.

## Verify

```sh
npm test
npm run typecheck
npm run build
```

The tests cover the original CSVs, duplicate prices, decimal amounts, backtracking, impossible assignments and the full range of order sizes. The optional build runs with `node dist/main.js` and reads the same `data/` directory.
