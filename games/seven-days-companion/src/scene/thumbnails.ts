// Small pictures of the saved designs. One hidden 3D view draws all of them, one after the other.
import type { GameData } from '../config/blocks.ts';
import type { Grid } from '../engine/grid.ts';
import { PALETTES } from '../map/palette.ts';
import { BaseScene } from './base-scene.ts';

const WIDTH = 480;
const HEIGHT = 340;
/** Closer than in the 3D view: a small picture needs a large base. */
const PICTURE_ROOM = 0.8;
const pictures = new WeakMap<Grid, string>();
let scene: BaseScene | null = null;

export function thumbnailOf(grid: Grid, player: number | null, data: GameData): string {
	const known = pictures.get(grid);
	if (known) return known;
	if (!scene) {
		const canvas = document.createElement('canvas');
		scene = new BaseScene(canvas);
		scene.setSize(WIDTH, HEIGHT);
	}
	scene.show({ grid, stage: 'last', materials: data.materials, palette: PALETTES.day, player });
	scene.frameBase({ room: PICTURE_ROOM });
	const picture = scene.takePicture();
	pictures.set(grid, picture);
	return picture;
}
