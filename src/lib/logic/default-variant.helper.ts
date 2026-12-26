type OptionValue = { value?: string | null }
type ProductOption = { id?: string | null; values?: OptionValue[] | null }
type VariantOption = { optionId?: string | null; value?: string | null }
type PickableVariant = {
	id?: string | null
	title?: string | null
	options?: VariantOption[] | null
	stock?: number | null
	manageInventory?: boolean | null
	allowBackorder?: boolean | null
	active?: boolean | null
}

/** A variant a shopper can put in the bag now: live, and either untracked, in stock or open to backorder. */
export const isVariantPurchasable = (v: PickableVariant) =>
	v.active !== false && (!v.manageInventory || (v.stock || 0) > 0 || !!v.allowBackorder)

/**
 * The variant a product page opens on.
 *
 * - A `?variant_id=` that names one of the product's variants wins, in stock or not: it is a shared
 *   or reloaded link to that exact choice.
 * - A product without options opens on its `default` variant.
 * - Otherwise the seller's option order decides, not the order the variants were created in: the
 *   variant carrying the first value of every option, in the order the options are listed. When that
 *   combination does not exist, the next one in the same order (the most leading first values, then
 *   the earliest later values). If that variant cannot be bought, the first one in the same order
 *   that can; if none can, the seller's first choice still shows, as sold out.
 */
export const pickInitialVariant = <V extends PickableVariant>(
	product: { options?: ProductOption[] | null; variants?: V[] | null } | null | undefined,
	variantId?: string | null
): V | undefined => {
	const variants = product?.variants || []
	if (!variants.length) return undefined

	if (variantId) {
		const linked = variants.find((v) => v.id === variantId)
		if (linked) return linked
	}

	const options = (product?.options || []).filter((o) => o?.values?.length)
	if (!options.length || variants.every((v) => !v.options?.length)) {
		return variants.find((v) => v.title === 'default') || variants[0]
	}

	// Each variant's place in the seller's order: for every option, the index of its value in that
	// option's list. A value the list does not carry sorts after every listed one.
	const rank = (v: V) =>
		options.map((o, i) => {
			const own = v.options?.find((vo) => vo?.optionId && vo.optionId === o.id) ?? (o.id ? undefined : v.options?.[i])
			const at = o.values!.findIndex((val) => val?.value === own?.value)
			return at < 0 ? Number.MAX_SAFE_INTEGER : at
		})
	const ranked = variants.map((v, at) => ({ v, at, key: rank(v) }))
	// Ties keep the engine's own order, so the result never depends on the sort's stability.
	ranked.sort((a, b) => {
		for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i]
		return a.at - b.at
	})

	const first = ranked[0].v
	if (isVariantPurchasable(first)) return first
	return ranked.find((r) => isVariantPurchasable(r.v))?.v || first
}
