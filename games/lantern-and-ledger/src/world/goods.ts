/** Things for sale. Each one stands on y = 0 and faces +z. */
import type { Kit } from '../sculpt/kit.ts';
import type { Random } from '../sculpt/random.ts';
import { block, carve, limb, loft, type Point } from '../sculpt/shapes.ts';

export type Good = (kit: Kit, random: Random) => void;

const POTIONS = ['#5f8f86', '#8c5a3a', '#6f7f3f', '#7d4650', '#48647c'] as const;
const COVERS = ['#6b3a30', '#3f5147', '#5b4a30', '#38465a', '#6a5a3c', '#4b3145'] as const;

export const bottle: Good = (kit, random) => {
	const plump = random.between(0.045, 0.075);
	const tall = random.between(0.13, 0.22);
	kit.add('glass', loft([{ y: 0, rx: plump * 0.8 }, { y: 0.02, rx: plump }, { y: tall * 0.5, rx: plump * 0.95 }, { y: tall * 0.72, rx: 0.02 }, { y: tall, rx: 0.018 }, { y: tall + 0.01, rx: 0.025 }], { sides: 8 }), { color: random.pick(POTIONS), vary: 0.2 });
	kit.add('wood', loft([{ y: tall, rx: 0.014 }, { y: tall + 0.035, rx: 0.017 }], { sides: 6 }), { color: '#8b6b47' });
};

export const books: Good = (kit, random) => {
	let x = -0.1;
	for (let book = 0; book < 5; book++) {
		const thick = random.between(0.03, 0.055);
		const tall = random.between(0.18, 0.26);
		const lean = book === 4 ? -0.2 : 0;
		kit.add('cloth', block(thick, tall, 0.16, { cut: 0.007 }), { at: [x + thick / 2, tall / 2, 0], turn: [0, 0, lean], color: random.pick(COVERS), vary: 0.08 });
		for (const band of [0.25, 0.75]) kit.add('brass', block(thick + 0.003, 0.008, 0.163, { cut: 0.002 }), { at: [x + thick / 2, tall * band, 0], turn: [0, 0, lean], color: '#94733c' });
		x += thick + 0.004;
	}
};

export const jar: Good = (kit, random) => {
	kit.add('stone', loft([{ y: 0, rx: 0.055 }, { y: 0.07, rx: 0.095 }, { y: 0.15, rx: 0.088 }, { y: 0.2, rx: 0.05 }, { y: 0.225, rx: 0.062 }], { sides: 9 }), { color: random.pick(['#8d6a4c', '#6d6a5a', '#7a4d3a']), vary: 0.1 });
	kit.add('cloth', loft([{ y: 0.2, rx: 0.068, fold: 0.1 }, { y: 0.23, rx: 0.066 }, { y: 0.24, rx: 0.02 }], { sides: 12, folds: 6 }), { color: '#a08c65' });
};

export const goblet: Good = (kit) => {
	kit.add('brass', loft([{ y: 0, rx: 0.045 }, { y: 0.012, rx: 0.04 }, { y: 0.025, rx: 0.012 }, { y: 0.08, rx: 0.012 }, { y: 0.09, rx: 0.02 }, { y: 0.11, rx: 0.04 }, { y: 0.17, rx: 0.052 }, { y: 0.168, rx: 0.044 }, { y: 0.12, rx: 0.03 }], { sides: 9 }), { color: '#a9823f' });
};

export const helm: Good = (kit) => {
	kit.add('iron', loft([{ y: 0, rx: 0.115, rz: 0.135, keel: 0.02 }, { y: 0.11, rx: 0.11, rz: 0.13, keel: 0.02 }, { y: 0.19, rx: 0.075, rz: 0.095 }, { y: 0.235, rx: 0.02, rz: 0.03 }], { sides: 10 }), { color: '#8f9391', vary: 0.14 });
	kit.add('unlit', block(0.15, 0.018, 0.03, { cut: 0.004 }), { at: [0, 0.105, 0.128], color: '#050606', vary: 0 });
	kit.add('brass', block(0.016, 0.15, 0.02, { cut: 0.004 }), { at: [0, 0.09, 0.156], turn: [-0.05, 0, 0], color: '#96733a' });
};

export const casket: Good = (kit) => {
	kit.add('wood', block(0.24, 0.12, 0.16, { cut: 0.01 }), { at: [0, 0.06, 0], color: '#5f3f2a' });
	kit.add('wood', carve([[-0.12, 0.125, -0.08], [0.12, 0.125, -0.08], [-0.12, 0.125, 0.08], [0.12, 0.125, 0.08], [-0.09, 0.175, -0.045], [0.09, 0.175, -0.045], [-0.09, 0.175, 0.045], [0.09, 0.175, 0.045]]), { color: '#6b4830' });
	kit.add('brass', block(0.035, 0.045, 0.012, { cut: 0.005 }), { at: [0, 0.115, 0.083], color: '#a88240' });
};

export const scrolls: Good = (kit, random) => {
	const spots: Point[] = [[-0.05, 0.028, 0], [0.012, 0.028, 0.01], [0.07, 0.028, -0.01], [-0.02, 0.078, 0], [0.042, 0.078, 0]];
	for (const [x, y, z] of spots) {
		kit.add('cloth', limb([[x, y, z - 0.11], [x, y, z + 0.11]], [0.028], { sides: 7, steps: 1 }), { color: random.pick(['#b8a67d', '#a8956c', '#c0ae85']), vary: 0.07 });
		kit.add('cloth', limb([[x, y, z + 0.03], [x, y, z + 0.045]], [0.0305], { sides: 7, steps: 1 }), { color: '#6b2f28' });
	}
};

export const lamp: Good = (kit) => {
	kit.add('brass', loft([{ y: 0, rx: 0.06 }, { y: 0.02, rx: 0.055 }, { y: 0.035, rx: 0.03 }, { y: 0.06, rx: 0.075, rz: 0.055 }, { y: 0.09, rx: 0.06, rz: 0.045 }, { y: 0.1, rx: 0.02 }], { sides: 9 }), { color: '#8f6d38' });
	kit.add('brass', limb([[0.06, 0.07, 0], [0.11, 0.08, 0], [0.145, 0.105, 0]], [0.024, 0.018, 0.012], { sides: 6 }), { color: '#8f6d38' });
	kit.add('brass', limb([[-0.06, 0.055, 0], [-0.11, 0.07, 0], [-0.095, 0.11, 0], [-0.055, 0.09, 0]], [0.008], { sides: 5 }), { color: '#8f6d38' });
};

/** Hangs flat on a wall, with its middle at y = 0. */
export const shield: Good = (kit) => {
	const outline: [number, number][] = [[0, 0.36], [0.17, 0.33], [0.28, 0.27], [0.27, 0.03], [0.19, -0.19], [0, -0.4]];
	const rim = [...outline, ...outline.slice(1, -1).map(([x, y]): [number, number] => [-x, y]).reverse()];
	kit.add('wood', carve([...rim.map(([x, y]): Point => [x, y, 0]), ...rim.map(([x, y]): Point => [x * 0.86, y * 0.88, 0.05]), [0, 0.02, 0.085], [0, -0.2, 0.075]]), { color: '#5a3029', vary: 0.1 });
	const edge = rim.map(([x, y]): Point => [x, y, 0.02]);
	kit.add('iron', limb([...edge, edge[0]], [0.018], { sides: 5, steps: 30 }), { color: '#8a857a' });
	kit.add('iron', loft([{ y: 0, rx: 0.09 }, { y: 0.03, rx: 0.075 }, { y: 0.055, rx: 0.02 }], { sides: 9 }), { at: [0, 0.03, 0.065], turn: [Math.PI / 2, 0, 0], color: '#9a958a' });
	for (const [x, y] of rim) kit.add('brass', loft([{ y: 0, rx: 0.014 }, { y: 0.012, rx: 0.006 }], { sides: 5 }), { at: [x * 0.92, y * 0.92, 0.035], turn: [Math.PI / 2, 0, 0], color: '#a88240' });
};

/** Hangs point down from y = 0. */
export const sword: Good = (kit) => {
	kit.add('iron', carve([[-0.026, -0.2, 0], [0.026, -0.2, 0], [0, -0.2, 0.009], [0, -0.2, -0.009], [-0.018, -0.85, 0], [0.018, -0.85, 0], [0, -0.95, 0]]), { color: '#a5aba9' });
	kit.add('brass', limb([[-0.11, -0.2, 0], [0, -0.185, 0], [0.11, -0.2, 0]], [0.012, 0.016, 0.012], { sides: 5 }), { color: '#96733a' });
	kit.add('wood', limb([[0, -0.19, 0], [0, -0.045, 0]], [0.014, 0.012], { sides: 6, steps: 2 }), { color: '#3b281d' });
	kit.add('brass', loft([{ y: -0.045, rx: 0.012 }, { y: -0.02, rx: 0.024 }, { y: 0, rx: 0.008 }], { sides: 7 }), { color: '#96733a' });
};

/** Dried herbs that hang from y = 0. */
export const herbs: Good = (kit, random) => {
	const green = random.pick(['#5c6238', '#6d6640', '#54603f', '#75604a']);
	for (let stalk = 0; stalk < 9; stalk++) {
		const [x, z] = [random.around(0.07), random.around(0.07)];
		const length = random.between(0.2, 0.36);
		kit.add('plant', limb([[0, 0, 0], [x * 0.3, -0.08, z * 0.3], [x, -length, z]], [0.004, 0.005, 0.003], { sides: 3, steps: 3 }), { color: green });
		kit.add('plant', carve([[x, -length * 0.55, z], [x + 0.022, -length * 0.8, z], [x - 0.022, -length * 0.8, z], [x, -length * 0.8, z + 0.022], [x, -length * 0.8, z - 0.022], [x, -length * 1.12, z]]), { color: green, vary: 0.2 });
	}
	kit.add('cloth', loft([{ y: -0.08, rx: 0.022 }, { y: -0.05, rx: 0.02 }], { sides: 6 }), { color: '#9b8358' });
};

export const SHELF_GOODS: readonly Good[] = [bottle, books, jar, goblet, helm, casket, scrolls, lamp, bottle, jar];

/** The balance on the counter. */
export const scales: Good = (kit) => {
	const brass = { color: '#b48a43', vary: 0.09 };
	kit.add('brass', loft([{ y: 0, rx: 0.09 }, { y: 0.015, rx: 0.088 }, { y: 0.03, rx: 0.05 }, { y: 0.05, rx: 0.016 }, { y: 0.2, rx: 0.012 }, { y: 0.21, rx: 0.021 }, { y: 0.225, rx: 0.012 }, { y: 0.37, rx: 0.009 }, { y: 0.39, rx: 0.019 }, { y: 0.42, rx: 0.004 }], { sides: 9 }), brass);
	const tilt = 0.035;
	kit.add('brass', limb([[-0.18, 0.36 + tilt, 0], [-0.09, 0.385, 0], [0, 0.375, 0], [0.09, 0.365, 0], [0.18, 0.36 - tilt, 0]], [0.006, 0.009, 0.011, 0.009, 0.006], { sides: 5 }), brass);
	for (const side of [-1, 1]) {
		const top: Point = [side * 0.18, 0.36 - side * tilt, 0];
		const dish = top[1] - 0.2;
		for (let chain = 0; chain < 3; chain++) {
			const angle = (chain / 3) * Math.PI * 2;
			kit.add('brass', limb([top, [top[0] + Math.sin(angle) * 0.062, dish + 0.01, Math.cos(angle) * 0.062]], [0.0018], { sides: 3, steps: 1 }), brass);
		}
		kit.add('brass', loft([{ y: dish - 0.018, rx: 0.02 }, { y: dish - 0.01, rx: 0.045 }, { y: dish + 0.01, rx: 0.068 }, { y: dish + 0.008, rx: 0.06 }, { y: dish - 0.006, rx: 0.03 }], { sides: 10 }), { ...brass, at: [top[0], 0, 0] });
	}
};

export const coins: Good = (kit, random) => {
	const stacks: [number, number, number][] = [[0, 0, 6], [0.045, 0.012, 3], [0.018, 0.045, 4]];
	for (const [x, z, count] of stacks) {
		for (let coin = 0; coin < count; coin++) kit.add('brass', loft([{ y: 0, rx: 0.02 }, { y: 0.0055, rx: 0.02 }], { sides: 9 }), { at: [x + random.around(0.0025), coin * 0.006, z + random.around(0.0025)], turn: [0, random.around(3), 0], color: '#c79a48' });
	}
	for (const [x, z] of [[-0.05, 0.03], [0.085, 0.05], [0.06, 0.085]]) kit.add('brass', loft([{ y: 0, rx: 0.02 }, { y: 0.005, rx: 0.02 }], { sides: 9 }), { at: [x, 0, z], color: '#c79a48' });
};

/** A small lantern for a grave, with four sides. */
export const graveLight: Good = (kit) => {
	const iron = { color: '#7d7a72', vary: 0.13 };
	kit.add('iron', loft([{ y: 0.006, rx: 0.062 }, { y: 0.022, rx: 0.062 }, { y: 0.03, rx: 0.05 }], { sides: 4, twist: Math.PI / 4 }), iron);
	for (const x of [-1, 1]) for (const z of [-1, 1]) kit.add('iron', limb([[x * 0.034, 0.028, z * 0.034], [x * 0.034, 0.14, z * 0.034]], [0.005], { sides: 4, steps: 1 }), iron);
	kit.add('glass', loft([{ y: 0.03, rx: 0.042 }, { y: 0.14, rx: 0.042 }], { sides: 4, twist: Math.PI / 4 }), { color: '#6f97a0' });
	kit.add('iron', loft([{ y: 0.138, rx: 0.066 }, { y: 0.148, rx: 0.062 }, { y: 0.205, rx: 0.012 }, { y: 0.225, rx: 0.014 }, { y: 0.24, rx: 0.002 }], { sides: 4, twist: Math.PI / 4 }), iron);
	kit.add('iron', limb([[-0.02, 0.21, 0], [-0.025, 0.25, 0], [0, 0.272, 0], [0.025, 0.25, 0], [0.02, 0.21, 0]], [0.0035], { sides: 4 }), iron);
};

export function putAt(kit: Kit, random: Random, good: Good, at: Point, turn = 0, size = 1) {
	kit.inside({ at, turn: [0, turn, 0], size }, () => good(kit, random));
}

