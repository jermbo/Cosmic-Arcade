// Small pictures of the saved designs. One hidden 3D view draws all of them, one after the other.
import type { GameData } from '../config/blocks.ts';
import type { Design } from '../engine/save.ts';
import { PALETTES } from '../map/palette.ts';
import { BaseScene } from './base-scene.ts';

const WIDTH = 480;
const HEIGHT = 340;
const pictures = new WeakMap<Design['grid'], string>();
let scene: BaseScene | null = null;

export function thumbnailOf(design: Design, data: GameData): string {
	const known = pictures.get(design.grid);
	if (known) return known;
	if (!scene) {
		const canvas = document.createElement('canvas');
		scene = new BaseScene(canvas);
		scene.setSize(WIDTH, HEIGHT);
	}
	scene.show({ grid: design.grid, stage: 'last', materials: data.materials, palette: PALETTES.day, player: design.spot });
	scene.frameBase(design.grid);
	const picture = scene.takePicture();
	pictures.set(design.grid, picture);
	return picture;
}
