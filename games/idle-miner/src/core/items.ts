// Item kinds are numbers: planet * KIND_STRIDE + form, plus CRATE_OFFSET for a crate of that form.

/** Room for ten forms and their ten crates on each planet. */
export const KIND_STRIDE = 20;
export const CRATE_OFFSET = 10;
/** Bump when the kind numbers change, so saves can move their items over. */
export const KIND_VERSION = 2;

export const kindOf = (planet: number, form: number) => planet * KIND_STRIDE + form;
export const planetOfKind = (k: number) => Math.floor(k / KIND_STRIDE);
export const formOfKind = (k: number) => (k % KIND_STRIDE) % CRATE_OFFSET;
export const isCrate = (k: number) => k % KIND_STRIDE >= CRATE_OFFSET;
export const crateOf = (k: number) => k + CRATE_OFFSET;

/** An item kind from a save made before KIND_VERSION 2 (planet * 10 + form, crates at form + 5). */
export function kindFromV1(k: number): number {
	const planet = Math.floor(k / 10);
	const f = k % 10;
	return f >= 5 ? kindOf(planet, f - 5) + CRATE_OFFSET : kindOf(planet, f);
}
