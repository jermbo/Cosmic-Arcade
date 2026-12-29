// The marks around the live part: its frame, the floor of a ramp, and its handles.
import { BackSide, BufferGeometry, ConeGeometry, DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, LineDashedMaterial, LineSegments, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { FACES } from '../engine/build/box.ts';
import type { Face } from '../engine/build/box.ts';
import { acrossOf, WAYS } from '../engine/build/lane.ts';
import type { Bend, Landing, Step } from '../engine/build/lane.ts';
import { GROUND } from '../engine/grid.ts';
import type { Box, Spot } from '../engine/grid.ts';
import { HANDLE_COLORS } from '../map/handle-marks.ts';
import { handleSprite } from './handle-pictures.ts';

export interface Handles {
	/** The box with a frame. A line has none. */
	frame: Box | null;
	/** The box that the arrows stand on. */
	box: Box;
	faces: Face[];
	/** True when the arrows add copies, as on a group. */
	arrowsAdd: boolean;
	/** The bends of a line. While the player adds pieces, they are only dots. */
	bends: (Bend & { isChosen: boolean })[];
	/** The bend that the player can pull up. */
	lift: Bend | null;
	/** The plus in front of the end of a line. */
	plus: { from: Bend; way: number } | null;
	/** True while each click adds a piece. */
	isAdding: boolean;
}

/** The floor of a ramp. */
export interface Ribbon {
	steps: Step[];
	landings: Landing[];
	width: number;
}

/** What the player can take. */
export type Grip = { kind: 'bend'; at: number } | { kind: 'plus' } | { kind: 'lift' } | { kind: 'face'; face: Face; isAdding: boolean };

export interface Handle {
	grip: Grip;
	mark: Object3D;
	/** Where it belongs on the base. */
	origin: Vector3;
	/** The way from there to the mark, and the way that it is pulled. */
	way: Vector3;
	/** How far away the mark is and how large it is, in pixels. */
	gap: number;
	size: number;
}

const UP = new Vector3(0, 1, 0);
const CONE = new ConeGeometry(0.55, 1, 20);
/** Seen from above, the arrow for the height would lie on its bend. The buttons Up and Down still work. */
const FROM_ABOVE = 0.8;
const GAPS = { bend: 0, plus: 62, lift: 44, face: 28 };
const SIZES = { bend: 32, dot: 13, plus: 34, arrow: 19 };

export class LiveMarks {
	readonly group = new Group();
	handles: Handle[] = [];
	private readonly ribbon = new Group();
	private dots: { mark: Object3D; origin: Vector3 }[] = [];
	private plusLine: { line: Line; handle: Handle } | null = null;
	private readonly isTouch = matchMedia('(pointer: coarse)').matches;

	constructor() {
		this.group.add(this.ribbon);
	}

	showRibbon(ribbon: Ribbon | null, plot: number, color: string) {
		clear(this.ribbon);
		if (ribbon) this.ribbon.add(ribbonOf(ribbon, plot, color));
	}

	show(handles: Handles | null, plot: number, color: string) {
		for (const child of [...this.group.children]) if (child !== this.ribbon) this.group.remove(child);
		this.handles = [];
		this.dots = [];
		this.plusLine = null;
		if (!handles) return;
		const { frame, box, faces, arrowsAdd, bends, lift, plus, isAdding } = handles;
		if (frame) this.group.add(frameOf(frame, plot, color));
		for (const { face, axis, way } of FACES) {
			if (!faces.includes(face)) continue;
			const direction = new Vector3(axis === 0 ? way : 0, axis === 2 ? way : 0, axis === 1 ? way : 0);
			const mark = arrowsAdd ? handleSprite('plus') : arrow(direction);
			this.add({ grip: { kind: 'face', face, isAdding: arrowsAdd }, mark, origin: edgeOf(box, face, plot), way: direction, gap: GAPS.face, size: arrowsAdd ? SIZES.plus * 0.8 : SIZES.arrow });
		}
		bends.forEach((bend, at) => {
			const origin = placeOf(bend, plot);
			// While the player adds pieces, a bend is only a dot. Nothing there can be taken by accident.
			if (isAdding) {
				const mark = handleSprite('dot');
				this.dots.push({ mark, origin });
				this.group.add(mark);
			} else this.add({ grip: { kind: 'bend', at }, mark: handleSprite(bend.isChosen ? 'chosen' : 'move'), origin, way: UP, gap: GAPS.bend, size: SIZES.bend });
		});
		if (lift) this.add({ grip: { kind: 'lift' }, mark: arrow(UP), origin: placeOf(lift, plot), way: UP, gap: GAPS.lift, size: SIZES.arrow });
		// With a mouse, the next piece already follows the pointer.
		if (plus && (!isAdding || this.isTouch)) this.addPlus(placeOf(plus.from, plot), plus.way);
	}

	private addPlus(origin: Vector3, turn: number) {
		const [dx, dy] = WAYS[turn];
		const handle: Handle = { grip: { kind: 'plus' }, mark: handleSprite('plus'), origin, way: new Vector3(dx, 0, dy), gap: GAPS.plus, size: SIZES.plus };
		const line = new Line(new BufferGeometry(), new LineDashedMaterial({ color: HANDLE_COLORS.add, depthTest: false, transparent: true, dashSize: 0.3, gapSize: 0.22 }));
		line.renderOrder = 11;
		this.plusLine = { line, handle };
		this.group.add(line);
		this.add(handle);
	}

	private add(handle: Handle) {
		this.handles.push(handle);
		this.group.add(handle.mark);
	}

	/** The marks keep their size on the screen. `height` is the height of the view in pixels. */
	place(camera: PerspectiveCamera, height: number) {
		const pixelAt = (place: Vector3) => (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(place)) / height;
		for (const { grip, mark, origin, way, gap, size } of this.handles) {
			const pixel = pixelAt(origin);
			mark.visible = grip.kind !== 'lift' || camera.position.clone().sub(origin).normalize().y < FROM_ABOVE;
			mark.position.copy(origin).addScaledVector(way, pixel * gap);
			mark.scale.setScalar(pixel * size);
		}
		for (const { mark, origin } of this.dots) {
			mark.position.copy(origin);
			mark.scale.setScalar(pixelAt(origin) * SIZES.dot);
		}
		if (this.plusLine) {
			const { line, handle } = this.plusLine;
			line.geometry.setFromPoints([handle.origin, handle.mark.position]);
			line.computeLineDistances();
		}
	}
}

function clear(group: Group) {
	for (const child of group.children) if (child instanceof Mesh) child.geometry.dispose();
	group.clear();
}

function placeOf({ x, y, z }: Spot, plot: number): Vector3 {
	return new Vector3(x + 0.5 - plot / 2, z - GROUND + 0.12, y + 0.5 - plot / 2);
}

/** The middle of one side of a box. */
function edgeOf(box: Box, face: Face, plot: number): Vector3 {
	const middle = { x: (box.x0 + box.x1 + 1) / 2, y: (box.y0 + box.y1 + 1) / 2, z: (box.z0 + box.z1 + 1) / 2 };
	middle[face[0] as 'x' | 'y' | 'z'] = face[1] === '0' ? box[face] : box[face] + 1;
	return new Vector3(middle.x - plot / 2, middle.z - GROUND, middle.y - plot / 2);
}

function arrow(way: Vector3): Mesh {
	const mesh = new Mesh(CONE, new MeshBasicMaterial({ color: HANDLE_COLORS.change, depthTest: false, transparent: true }));
	const outline = new Mesh(CONE, new MeshBasicMaterial({ color: HANDLE_COLORS.edge, depthTest: false, transparent: true, side: BackSide }));
	outline.scale.setScalar(1.3);
	mesh.renderOrder = 12;
	outline.renderOrder = 11;
	mesh.add(outline);
	mesh.quaternion.setFromUnitVectors(UP, way);
	return mesh;
}

/** Above the block, so it does not flicker, and with a small gap between two tiles. */
const LIFT = 0.05;
const IN = 0.08;

/** Thin tiles on top of the ramp, one for each cell. */
function ribbonOf({ steps, landings, width }: Ribbon, plot: number, color: string): Mesh {
	const half = plot / 2;
	const points: number[] = [];
	const tile = (x: number, y: number, heightAt: (dx: number, dy: number) => number) => {
		const corner = (dx: number, dy: number) => [x + dx - half, heightAt(dx, dy) - GROUND + LIFT, y + dy - half];
		for (const [dx, dy] of [[IN, IN], [IN, 1 - IN], [1 - IN, 1 - IN], [IN, IN], [1 - IN, 1 - IN], [1 - IN, IN]]) points.push(...corner(dx, dy));
	};
	const isGentle = steps.some(({ half: part }) => part === 1);
	for (const step of steps) {
		const share = isGentle && step.by ? 0.5 : 1;
		const start = step.z + step.by * step.half * share;
		for (const { x, y } of acrossOf(step, width)) tile(x, y, (dx, dy) => start + step.by * share * [1 - dy, dx, dy, 1 - dx][step.turn]);
	}
	for (const { x0, y0, x1, y1, z } of landings) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tile(x, y, () => z);
	const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)), new MeshBasicMaterial({ color, transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false }));
	mesh.renderOrder = 5;
	return mesh;
}

function frameOf(box: Box, plot: number, color: string): LineSegments {
	const half = plot / 2;
	const out = 0.03;
	const [x0, x1] = [box.x0 - half - out, box.x1 + 1 - half + out];
	const [y0, y1] = [box.z0 - GROUND - out, box.z1 + 1 - GROUND + out];
	const [z0, z1] = [box.y0 - half - out, box.y1 + 1 - half + out];
	const corners = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
	const lines = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7].flatMap((corner) => corners[corner]);
	const frame = new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(lines, 3)), new LineBasicMaterial({ color, depthTest: false, transparent: true }));
	frame.renderOrder = 10;
	return frame;
}
