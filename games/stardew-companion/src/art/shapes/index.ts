import { FOOD } from './food.ts';
import { GEAR } from './gear.ts';
import { HOME } from './home.ts';
import { PLANTS } from './plants.ts';
import { SEA } from './sea.ts';
import { STONES } from './stones.ts';

export const SHAPES = { ...PLANTS, ...FOOD, ...SEA, ...STONES, ...GEAR, ...HOME };
export type ShapeName = keyof typeof SHAPES;
