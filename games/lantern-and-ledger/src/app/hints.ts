/** Short lessons. Each one shows once, at the moment it helps. */
export const HINTS = {
	walk: 'Each step burns oil. If the lantern goes out, you stumble home and drop something.',
	draught: 'The flame leans toward this wall. Search it.',
	fight: 'Watch what it is about to do. Guard against a heavy blow, then strike for double.',
	bag: 'Your bag is full. Choose what to leave behind.',
	lowOil: 'The oil is getting low. You can go home from any room.',
	offer: 'Choose something from your shelves to show.',
	price: 'Move the price, and watch the customer before you ask.',
} as const;

export type HintId = keyof typeof HINTS;
