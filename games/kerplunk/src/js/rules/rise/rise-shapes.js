// The shapes of Rise. '#' is a block, '.' is empty. The player can turn a piece, so each shape is
// listed once, the way it starts. A higher weight comes more often.

import { makeShapeSet } from '../shapes/shape-set.js';

export const RISE_SHAPES = makeShapeSet([
	{ weight: 2, art: ['###'] },
	{ weight: 2, art: ['##', '#.'] },
	{ weight: 2, art: ['####'] },
	{ weight: 2, art: ['##', '##'] },
	{ weight: 3, art: ['.#.', '###'] },
	{ weight: 2, art: ['#..', '###'] },
	{ weight: 2, art: ['..#', '###'] },
	{ weight: 2, art: ['.##', '##.'] },
	{ weight: 2, art: ['##.', '.##'] },
]);
