// Self-check for the delivery estimate. No framework: run it with `bun run test`.
import assert from 'node:assert'
import { formatDayRange, getDeliveryEstimate } from './delivery-estimate.ts'

assert.strictEqual(formatDayRange('2027-01-02', '2027-01-04'), 'Jan 2 – 4')
assert.strictEqual(formatDayRange('2026-12-30'), 'Dec 30')

const asked: string[] = []
const reply = (response: () => Response) =>
	(async (url: string) => {
		asked.push(url)
		return response()
	}) as unknown as typeof fetch

const estimate = { readyToShip: true, shipBy: '2026-12-22', delivery: null }
assert.deepStrictEqual(await getDeliveryEstimate('prod_1', { variantId: 'var_1', fetch: reply(() => Response.json(estimate)) }), estimate)
assert.strictEqual(asked[0], '/api/products/prod_1/delivery-estimate?variantId=var_1')

// Switched off, failing or unreadable: null, never an error.
for (const response of [() => Response.json(null), () => new Response('', { status: 500 }), () => new Response('<html>')])
	assert.strictEqual(await getDeliveryEstimate('prod_1', { fetch: reply(response) }), null)

console.log('delivery-estimate.spec: all assertions passed')
