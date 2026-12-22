// The shapes of Lines, picked for filling rows and columns. '#' is a block, '.' is empty.
// Pieces never turn, so every form is listed. A higher weight comes more often.
// No piece has only 1 block: that is what the Single power-up gives.

import { makeShapeSet } from '../shapes/shape-set.js';

export const LINES_SHAPES = makeShapeSet([
	// Short lines
	{ weight: 2, art: ['##'] },
	{ weight: 2, art: ['#', '#'] },
	{ weight: 3, art: ['###'] },
	{ weight: 3, art: ['#', '#', '#'] },
	// Small corners
	{ weight: 2, art: ['##', '#.'] },
	{ weight: 2, art: ['##', '.#'] },
	{ weight: 2, art: ['#.', '##'] },
	{ weight: 2, art: ['.#', '##'] },
	// The square
	{ weight: 4, art: ['##', '##'] },
	// Long lines
	{ weight: 3, art: ['####'] },
	{ weight: 3, art: ['#', '#', '#', '#'] },
	{ weight: 2, art: ['#####'] },
	{ weight: 2, art: ['#', '#', '#', '#', '#'] },
	// Bent fours: T, S and Z, L and J
	{ weight: 1, art: ['###', '.#.'] },
	{ weight: 1, art: ['.#.', '###'] },
	{ weight: 1, art: ['#.', '##', '#.'] },
	{ weight: 1, art: ['.#', '##', '.#'] },
	{ weight: 1, art: ['.##', '##.'] },
	{ weight: 1, art: ['##.', '.##'] },
	{ weight: 1, art: ['#.', '##', '.#'] },
	{ weight: 1, art: ['.#', '##', '#.'] },
	{ weight: 1, art: ['#.', '#.', '##'] },
	{ weight: 1, art: ['.#', '.#', '##'] },
	{ weight: 1, art: ['##', '#.', '#.'] },
	{ weight: 1, art: ['##', '.#', '.#'] },
	{ weight: 1, art: ['###', '#..'] },
	{ weight: 1, art: ['###', '..#'] },
	{ weight: 1, art: ['#..', '###'] },
	{ weight: 1, art: ['..#', '###'] },
	// Big corners
	{ weight: 1, art: ['###', '#..', '#..'] },
	{ weight: 1, art: ['###', '..#', '..#'] },
	{ weight: 1, art: ['#..', '#..', '###'] },
	{ weight: 1, art: ['..#', '..#', '###'] },
	// Big blocks
	{ weight: 2, art: ['###', '###'] },
	{ weight: 2, art: ['##', '##', '##'] },
	{ weight: 2, art: ['###', '###', '###'] },
]);
export const LONGEST_LINES_SHAPE = 5;
