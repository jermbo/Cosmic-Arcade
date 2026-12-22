/** Small shared helpers for color names. The parts themselves are Shape, Mini, Words and Icon. */
import { COLOR_NAMES, SHAPE_NAMES } from '../core/words.ts';

export const colorName = (c: number) => COLOR_NAMES[c][0].toUpperCase() + COLOR_NAMES[c].slice(1);
export const colorLabel = (c: number) => `${colorName(c)} (${SHAPE_NAMES[c]})`;
