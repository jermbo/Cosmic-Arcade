// One block of the grid, packed in 32 bits: kind (3), then what that kind needs.
// A block has a material now and a material for later. They are the same when there is no upgrade planned.
// The lower 16 bits are the whole cell of version 0.2.0. New things go above them, so old saved bases still open.

/** Air above the ground, earth below it. */
export const EMPTY = 0;
/** Air below the ground, where the player dug the earth out. */
export const DUG = 1 << 13;

const KIND_BLOCK = 2 << 13;
const KIND_FITTING = 3 << 13;
const KIND_MASK = 7 << 13;

/** The first 16 shapes fit in the old cell. The rest of the number goes on top. */
const LOW_SHAPE_BITS = 4;
const LOW_SHAPE_MASK = 15;
const HIGH_SHAPE_AT = 16;
const HIGH_SHAPE_MASK = 7;
const TILT_AT = 19;
const TILT_MASK = 7;
const USED_BITS = 22;
/** No cell uses this bit. */
const FREE_BIT = 1 << 12;

/** 0 back, 1 right, 2 front, 3 left. */
export type Turn = 0 | 1 | 2 | 3;
/** Which way is up. A block tilts first and turns after that. See `TILTS` in orient.ts. */
export type Tilt = 0 | 1 | 2 | 3 | 4 | 5;
export const TILT_COUNT = 6;
/** Which build a number is about: the first one, or the one after the upgrades. */
export type Stage = 'first' | 'last';

export const block = (material: number, shape = 0, turn = 0, later = material, tilt = 0): number =>
	KIND_BLOCK | turn | ((shape & LOW_SHAPE_MASK) << 2) | (material << 6) | (later << 9) | ((shape >> LOW_SHAPE_BITS) << HIGH_SHAPE_AT) | (tilt << TILT_AT);
export const fitting = (kind: number, turn = 0): number => KIND_FITTING | turn | (kind << 2);

export const isBlock = (cell: number): boolean => (cell & KIND_MASK) === KIND_BLOCK;
export const isFitting = (cell: number): boolean => (cell & KIND_MASK) === KIND_FITTING;
export const isThing = (cell: number): boolean => cell >= KIND_BLOCK;

export const turnOf = (cell: number): Turn => (cell & 3) as Turn;
export const tiltOf = (cell: number): Tilt => (isBlock(cell) ? (cell >> TILT_AT) & TILT_MASK : 0) as Tilt;
export const shapeOf = (cell: number): number => ((cell >> 2) & LOW_SHAPE_MASK) | (((cell >> HIGH_SHAPE_AT) & HIGH_SHAPE_MASK) << LOW_SHAPE_BITS);
export const fittingOf = (cell: number): number => (cell >> 2) & 255;
export const firstMaterial = (cell: number): number => (cell >> 6) & 7;
export const lastMaterial = (cell: number): number => (cell >> 9) & 7;
export const materialOf = (cell: number, stage: Stage): number => (stage === 'first' ? firstMaterial(cell) : lastMaterial(cell));

export const withTurn = (cell: number, turn: number): number => (cell & ~3) | (turn & 3);
export const withTilt = (cell: number, tilt: number): number => (cell & ~(TILT_MASK << TILT_AT)) | (tilt << TILT_AT);
export const withMaterials = (cell: number, first: number, last: number): number => block(first, shapeOf(cell), turnOf(cell), last, tiltOf(cell));

/** True when a saved number is a block or fitting that this version knows. */
export function isKnownCell(cell: number, counts: { materials: number; shapes: number; fittings: number }): boolean {
	if (cell === EMPTY || cell === DUG) return true;
	if (isBlock(cell)) {
		const isGoodMaterial = firstMaterial(cell) < counts.materials && lastMaterial(cell) < counts.materials && lastMaterial(cell) >= firstMaterial(cell);
		return isGoodMaterial && shapeOf(cell) < counts.shapes && tiltOf(cell) < TILT_COUNT && !(cell & FREE_BIT) && cell >> USED_BITS === 0;
	}
	return isFitting(cell) && fittingOf(cell) < counts.fittings && cell < KIND_FITTING + (1 << 10);
}
