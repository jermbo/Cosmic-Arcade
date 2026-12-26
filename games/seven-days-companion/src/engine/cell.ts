// One block of the grid, packed in 16 bits: kind (3), then what that kind needs.
// A block has a material now and a material for later. They are the same when there is no upgrade planned.

/** Air above the ground, earth below it. */
export const EMPTY = 0;
/** Air below the ground, where the player dug the earth out. */
export const DUG = 1 << 13;

const KIND_BLOCK = 2 << 13;
const KIND_FITTING = 3 << 13;
const KIND_MASK = 7 << 13;

/** 0 back, 1 right, 2 front, 3 left. */
export type Turn = 0 | 1 | 2 | 3;
/** Which build a number is about: the first one, or the one after the upgrades. */
export type Stage = 'first' | 'last';

export const block = (material: number, shape = 0, turn = 0, later = material): number => KIND_BLOCK | turn | (shape << 2) | (material << 6) | (later << 9);
export const fitting = (kind: number, turn = 0): number => KIND_FITTING | turn | (kind << 2);

export const isBlock = (cell: number): boolean => (cell & KIND_MASK) === KIND_BLOCK;
export const isFitting = (cell: number): boolean => (cell & KIND_MASK) === KIND_FITTING;
export const isThing = (cell: number): boolean => cell >= KIND_BLOCK;

export const turnOf = (cell: number): Turn => (cell & 3) as Turn;
export const shapeOf = (cell: number): number => (cell >> 2) & 15;
export const fittingOf = (cell: number): number => (cell >> 2) & 255;
export const firstMaterial = (cell: number): number => (cell >> 6) & 7;
export const lastMaterial = (cell: number): number => (cell >> 9) & 7;
export const materialOf = (cell: number, stage: Stage): number => (stage === 'first' ? firstMaterial(cell) : lastMaterial(cell));

export const withTurn = (cell: number, turn: number): number => (cell & ~3) | (turn & 3);
export const withMaterials = (cell: number, first: number, last: number): number => block(first, shapeOf(cell), turnOf(cell), last);

/** True when a saved number is a block or fitting that this version knows. */
export function isKnownCell(cell: number, counts: { materials: number; shapes: number; fittings: number }): boolean {
	if (cell === EMPTY || cell === DUG) return true;
	if (isBlock(cell)) return shapeOf(cell) < counts.shapes && firstMaterial(cell) < counts.materials && lastMaterial(cell) < counts.materials && lastMaterial(cell) >= firstMaterial(cell) && cell >> 12 === KIND_BLOCK >> 12;
	return isFitting(cell) && fittingOf(cell) < counts.fittings && cell < KIND_FITTING + (1 << 10);
}
