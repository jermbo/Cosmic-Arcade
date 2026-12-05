/** Boat drawing helpers and types, shared by Boat.svelte and the harbor. */

export type BoatState = 'afloat' | 'sunk' | 'ghost' | 'lifted' | 'bad';

/** The hull outline: a round stern on the left and a soft point at the bow. */
export function hullPath(w: number, inset: number) {
	const t = 11 + inset;
	const b = 89 - inset;
	const s = 8 + inset;
	const bow = w - 6 - inset * 1.4;
	const r = 22 - inset * 0.4;
	return `M ${s + r} ${t} H ${w - 62} C ${w - 30} ${t}, ${bow - 2} ${34 + inset * 0.3}, ${bow} 50 C ${bow - 2} ${66 - inset * 0.3}, ${w - 30} ${b}, ${w - 62} ${b} H ${s + r} Q ${s} ${b} ${s} ${b - r} V ${t + r} Q ${s} ${t} ${s + r} ${t} Z`;
}
