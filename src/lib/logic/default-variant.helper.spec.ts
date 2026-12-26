// Self-check for the variant a product page opens on. No framework: run it with `bun run test`.
import assert from 'node:assert'
import { pickInitialVariant } from './default-variant.helper.ts'

const options = [
	{ id: 'size', values: [{ value: '2.2' }] },
	{ id: 'pack', values: [{ value: 'Set of 8' }] },
	{ id: 'type', values: [{ value: 'Round' }, { value: 'Square' }, { value: 'Square+round combo' }] }
]
const variant = (id: string, type: string, extra: Record<string, unknown> = {}) => ({
	id,
	title: `2.2 / Set of 8 / ${type}`,
	stock: 5,
	manageInventory: true,
	allowBackorder: false,
	active: true,
	options: [
		{ optionId: 'size', value: '2.2' },
		{ optionId: 'pack', value: 'Set of 8' },
		{ optionId: 'type', value: type }
	],
	...extra
})
// Created Square first, so the engine lists it first; the seller lists Round first.
const variants = [variant('sq', 'Square'), variant('rd', 'Round'), variant('combo', 'Square+round combo')]

// The seller's option order wins over the order the variants were created in.
assert.strictEqual(pickInitialVariant({ options, variants })?.id, 'rd', 'opens on the first value of every option')

// The seller reorders the values: the page follows.
{
	const reordered = [options[0], options[1], { id: 'type', values: [options[2].values[2], options[2].values[0], options[2].values[1]] }]
	assert.strictEqual(pickInitialVariant({ options: reordered, variants })?.id, 'combo', 'follows a reordered value list')
}

// The all-first-values combination does not exist: the most leading first values, then the earliest later value.
{
	const opts = [
		{ id: 'colour', values: [{ value: 'Gold' }, { value: 'Silver' }] },
		{ id: 'size', values: [{ value: 'S' }, { value: 'M' }, { value: 'L' }] }
	]
	const v = (id: string, colour: string, size: string) => ({
		id,
		options: [
			{ optionId: 'colour', value: colour },
			{ optionId: 'size', value: size }
		]
	})
	const vs = [v('sl', 'Silver', 'S'), v('gl', 'Gold', 'L'), v('gm', 'Gold', 'M')]
	assert.strictEqual(pickInitialVariant({ options: opts, variants: vs })?.id, 'gm', 'Gold S missing: Gold M, not Silver S')

	// No variant carries the first colour either: the earliest combination that does exist.
	const silverOnly = [v('sl', 'Silver', 'L'), v('sm', 'Silver', 'M')]
	assert.strictEqual(pickInitialVariant({ options: opts, variants: silverOnly })?.id, 'sm')
}

// The seller's first choice is sold out: the next one in the seller's order that can be bought.
{
	const vs = [variant('sq', 'Square'), variant('rd', 'Round', { stock: 0 }), variant('combo', 'Square+round combo')]
	assert.strictEqual(pickInitialVariant({ options, variants: vs })?.id, 'sq', 'skips a sold-out first choice, in seller order')

	// Backorder or untracked stock still counts as buyable.
	const backorder = [variant('sq', 'Square'), variant('rd', 'Round', { stock: 0, allowBackorder: true })]
	assert.strictEqual(pickInitialVariant({ options, variants: backorder })?.id, 'rd', 'backorder is buyable')
	const untracked = [variant('sq', 'Square'), variant('rd', 'Round', { stock: 0, manageInventory: false })]
	assert.strictEqual(pickInitialVariant({ options, variants: untracked })?.id, 'rd', 'untracked is buyable')

	// Nothing can be bought: the seller's first choice still shows.
	const none = variants.map((x) => ({ ...x, stock: 0 }))
	assert.strictEqual(pickInitialVariant({ options, variants: none })?.id, 'rd', 'all sold out keeps the seller order')
}

// A product without options opens on its default variant, wherever it sits.
{
	const vs = [
		{ id: 'other', title: 'x' },
		{ id: 'def', title: 'default' }
	]
	assert.strictEqual(pickInitialVariant({ options: [], variants: vs })?.id, 'def')
	assert.strictEqual(pickInitialVariant({ variants: [{ id: 'only', title: 'Only' }] })?.id, 'only', 'falls back to the first variant')
	assert.strictEqual(pickInitialVariant({ options: [], variants: [] }), undefined)
	assert.strictEqual(pickInitialVariant(undefined), undefined)
}

// ?variant_id= names the variant, even a sold-out one; an unknown id falls back to the seller's order.
{
	assert.strictEqual(pickInitialVariant({ options, variants }, 'combo')?.id, 'combo')
	const vs = [variant('sq', 'Square', { stock: 0 }), variant('rd', 'Round')]
	assert.strictEqual(pickInitialVariant({ options, variants: vs }, 'sq')?.id, 'sq', 'a linked sold-out variant still opens')
	assert.strictEqual(pickInitialVariant({ options, variants }, 'gone')?.id, 'rd', 'an unknown id falls back')
	assert.strictEqual(pickInitialVariant({ options, variants }, '')?.id, 'rd', 'an empty id is no id')
}

console.log('default-variant.helper: ok')
