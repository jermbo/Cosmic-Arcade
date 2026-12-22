// Item kinds are numbers: planet * KIND_STRIDE + form, plus CRATE_OFFSET for a crate of that form. A part is PART_KIND_BASE plus its place in PART_IDS.

import { PART_IDS } from '../content/parts.ts';
import type { PartId } from '../content/parts.ts';

/** Room for ten forms and their ten crates on each planet. */
export const KIND_STRIDE = 20;
export const CRATE_OFFSET = 10;
/** Bump when the kind numbers change, so saves can move their items over. */
export const KIND_VERSION = 2;

/** Parts are the same on every planet, so their numbers sit above all planet items. */
export const PART_KIND_BASE = 1000;
export const partKind = (id: PartId) => PART_KIND_BASE + PART_IDS.indexOf(id);
export const isPart = (k: number) => k >= PART_KIND_BASE;
export const partOfKind = (k: number): PartId => PART_IDS[k - PART_KIND_BASE];

export const kindOf = (planet: number, form: number) => planet * KIND_STRIDE + form;
export const planetOfKind = (k: number) => Math.floor(k / KIND_STRIDE);
export const formOfKind = (k: number) => (k % KIND_STRIDE) % CRATE_OFFSET;
export const isCrate = (k: number) => !isPart(k) && k % KIND_STRIDE >= CRATE_OFFSET;
export const crateOf = (k: number) => k + CRATE_OFFSET;

/** An item kind from a save made before KIND_VERSION 2 (planet * 10 + form, crates at form + 5). */
export function kindFromV1(k: number): number {
	const planet = Math.floor(k / 10);
	const f = k % 10;
	return f >= 5 ? kindOf(planet, f - 5) + CRATE_OFFSET : kindOf(planet, f);
}
