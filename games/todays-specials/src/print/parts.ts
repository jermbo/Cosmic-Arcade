/** The parts of the printed book: the color of each part, and the little icons. */

/** The color of each part of the book. */
export const PARTS = {
	start: { name: 'Start here', color: '#bd3d0b' },
	world: { name: 'The world', color: '#bd3d0b' },
	crew: { name: 'The crew', color: '#1f5fae' },
	job: { name: 'The job', color: '#7a3fae' },
	explore: { name: 'Explore', color: '#2a734d' },
	cook: { name: 'Cook', color: '#a85a00' },
	present: { name: 'Present', color: '#a82c61' },
	extras: { name: 'Extras', color: '#4e475c' },
	cut: { name: 'Cut out', color: '#2b2733' },
} as const;

export type PartId = keyof typeof PARTS;

export const ICONS = {
	job: 'M8 14h48v36H8ZM8 24h48M15 33h26M15 41h34M24 10h16v8H24Z',
	explore: 'M26 10a18 18 0 1 0 .1 0M39 41l18 17M26 19v18M17 28h18',
	cook: 'M32 16a22 22 0 1 0 .1 0M32 26v13l9 6M25 6h14M32 6v10M50 16l5-5',
	present: 'M8 46q2-28 24-28t24 28ZM4 46h56v6H4ZM32 18v-6M28 10h8M16 36q4-10 12-12',
	deck: 'M14 18h28v38H14ZM20 12h30v38M28 30q6-8 8 0 2-8 8 0-4 8-8 12-4-4-8-12',
	pencil: 'M10 54l4-14 30-30 10 10-30 30ZM14 40l10 10M38 16l10 10',
	bubble: 'M10 14h44v28H30l-14 12 2-12h-8ZM22 28h.5M32 28h.5M42 28h.5',
};

export type IconName = keyof typeof ICONS;
