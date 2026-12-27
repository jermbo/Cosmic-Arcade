// The plot as a slab of earth, cut out of the world. Holes in it show the layers of soil.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { isBlock } from '../engine/cell.ts';
import { GROUND, isEarth } from '../engine/grid.ts';
import type { Grid } from '../engine/grid.ts';

type Corner = [number, number, number];

/** Only the faces that can be seen. `top` is the highest layer to show. */
export function groundGeometry(grid: Grid, top: number, soil: [string, string, string]): BufferGeometry {
	const { size } = grid;
	const layer = size * size;
	const half = size / 2;
	const highest = Math.min(GROUND - 1, top);
	const [grass, dirt, stone] = soil.map((color) => new Color(color));
	const positions: number[] = [];
	const normals: number[] = [];
	const colors: number[] = [];
	const uvs: number[] = [];

	const addFace = (corners: [Corner, Corner, Corner, Corner], normal: Corner, color: Color) => {
		for (const at of [0, 1, 2, 0, 2, 3]) {
			positions.push(...corners[at]);
			normals.push(...normal);
			colors.push(color.r, color.g, color.b);
			uvs.push(at === 1 || at === 2 ? 1 : 0, at >= 2 ? 1 : 0);
		}
	};
	const isShown = (index: number, z: number) => z <= highest && isEarth(grid, index);
	const isCovered = (index: number, z: number) => z <= highest && (isEarth(grid, index) || isBlock(grid.cells[index]));

	for (let z = 0; z <= highest; z++) {
		const side = new Color().lerpColors(stone, dirt, z / (GROUND - 1));
		for (let position = 0; position < layer; position++) {
			const index = z * layer + position;
			if (!isShown(index, z)) continue;
			const x = position % size;
			const y = Math.floor(position / size);
			const [x0, x1, y0, y1, low, high] = [x - half, x + 1 - half, y - half, y + 1 - half, z - GROUND, z + 1 - GROUND];
			if (!isCovered(index + layer, z + 1)) addFace([[x0, high, y1], [x1, high, y1], [x1, high, y0], [x0, high, y0]], [0, 1, 0], z === GROUND - 1 ? grass : dirt);
			if (x === 0 || !isCovered(index - 1, z)) addFace([[x0, low, y0], [x0, low, y1], [x0, high, y1], [x0, high, y0]], [-1, 0, 0], side);
			if (x === size - 1 || !isCovered(index + 1, z)) addFace([[x1, low, y1], [x1, low, y0], [x1, high, y0], [x1, high, y1]], [1, 0, 0], side);
			if (y === 0 || !isCovered(index - size, z)) addFace([[x1, low, y0], [x0, low, y0], [x0, high, y0], [x1, high, y0]], [0, 0, -1], side);
			if (y === size - 1 || !isCovered(index + size, z)) addFace([[x0, low, y1], [x1, low, y1], [x1, high, y1], [x0, high, y1]], [0, 0, 1], side);
		}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
	geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
	geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
	geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
	return geometry;
}
