/**
 * When a product ordered now arrives, worked out by the backend from its lead time, the store's
 * off days and holidays, and the shipping rate: the same sums as checkout. Dates are YYYY-MM-DD.
 */
export interface DeliveryEstimate {
	readyToShip: boolean
	leadTime: { min: number; max: number; unit: 'hours' | 'days' | 'business_days' | 'weeks' }
	/** The warehouse's public label, if the store gave it one. */
	shipsFrom: string | null
	shipFrom: string
	shipBy: string
	country: string | null
	/** By the rate checkout picks by itself: free or the cheapest. Null when the store has none for the country. */
	delivery: DeliveryOption | null
	/** The quickest rate, only when it arrives before `delivery` does. */
	fastest: DeliveryOption | null
	/** Every rate that fits, cheapest first: what checkout would offer. */
	options: DeliveryOption[]
}

/** A shipping rate, its price and its dates. */
export interface DeliveryOption {
	name: string
	price: number
	from: string
	to: string
	minDays: number
	maxDays: number
}

/**
 * Ask only when `page.data.store.deliveryEstimates` is true, and from the browser: the answer
 * changes with the time of day, so it must not end up in a cached page. Null when there is no
 * estimate or it cannot be read; it never throws.
 */
export async function getDeliveryEstimate(
	productId: string,
	{ variantId, country, qty, fetch = globalThis.fetch }: { variantId?: string; country?: string; qty?: number; fetch?: typeof globalThis.fetch } = {}
): Promise<DeliveryEstimate | null> {
	try {
		const query = new URLSearchParams()
		if (variantId) query.set('variantId', variantId)
		if (country) query.set('country', country)
		if (qty) query.set('qty', String(qty))
		const response = await fetch(`/api/products/${encodeURIComponent(productId)}/delivery-estimate?${query}`)
		if (!response.ok) return null
		const estimate = await response.json()
		return estimate?.shipBy ? estimate : null
	} catch {
		return null
	}
}

/** "Jan 2 – 4", or one day when both are the same. In UTC, so a calendar day never shifts. */
export function formatDayRange(from: string, to: string = from, locale = 'en-US'): string {
	return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' })
		.formatRange(new Date(from), new Date(to))
		.replace(/[\u2009\u202f]/g, ' ')
}
