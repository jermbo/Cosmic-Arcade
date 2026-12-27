// The 3D view. It draws only when something changes: a still view costs no battery.
import {
	AmbientLight,
	BackSide,
	Box3,
	BoxGeometry,
	BufferGeometry,
	CanvasTexture,
	CatmullRomCurve3,
	Color,
	ConeGeometry,
	DataTexture,
	DirectionalLight,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	InstancedMesh,
	LineBasicMaterial,
	LineDashedMaterial,
	LineLoop,
	LineSegments,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	MeshToonMaterial,
	NearestFilter,
	Object3D,
	PCFShadowMap,
	PerspectiveCamera,
	Quaternion,
	Raycaster,
	RedFormat,
	Scene,
	SRGBColorSpace,
	TubeGeometry,
	Vector2,
	Vector3,
	WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FITTINGS } from '../config/blocks.ts';
import type { Material } from '../config/blocks.ts';
import { fittingOf, isBlock, isThing, materialOf, shapeOf, turnOf } from '../engine/cell.ts';
import type { Stage } from '../engine/cell.ts';
import { boundsOf, GROUND, isEarth, LAYERS, spotOf } from '../engine/grid.ts';
import type { Grid } from '../engine/grid.ts';
import { HOLD } from '../engine/stability.ts';
import { EYE_HEIGHT } from '../engine/sight.ts';
import { OTHER_SPOT, ROUTE_COLORS } from '../map/map-painter.ts';
import type { RouteLine } from '../map/map-painter.ts';
import type { Palette } from '../map/palette.ts';
import { figureGeometry, geometryOf, shapeKey } from './geometry.ts';
import { groundGeometry } from './ground.ts';

export interface ModelPicture {
	grid: Grid;
	stage: Stage;
	materials: Material[];
	palette: Palette;
	/** The highest layer to show. */
	top?: number;
	/** The layer that is open on the plan. It gets a frame. */
	layer?: number | null;
	holds?: Uint8Array | null;
	showsStability?: boolean;
	/** The cells of the open step. All others are pale. */
	bright?: ReadonlySet<number> | null;
	/** Cells that get another color. */
	paint?: ReadonlyMap<number, string>;
	/** See-through blocks: a part that is not put down yet, or what is gone. */
	ghosts?: { index: number; color: string }[];
	routes?: RouteLine[];
	falls?: { from: number; to: number }[];
	player?: number | null;
	/** The other places to fight from. */
	otherSpots?: number[];
	/** The way of the zombie. It stands at the start until it walks. */
	walk?: number[];
	ranges?: { index: number; reach: number }[];
}

export interface Picked {
	index: number;
	/** True when the top of the block was tapped. */
	isTop: boolean;
}

/** Where the camera is and what it looks at. */
export interface View {
	position: Vector3;
	target: Vector3;
}

/** The camera for the whole base, and for the eyes of the player. */
const FAR_VIEW = { fov: 38, near: 0.5, rotateSpeed: 1, maxPolarAngle: Math.PI * 0.62, minDistance: 4 };
/** The camera turns around a point right in front of it. The other way of turning feels like looking around. */
const EYE_VIEW = { fov: 72, near: 0.05, rotateSpeed: -0.4, maxPolarAngle: Math.PI * 0.95, minDistance: 0.01 };
const EYE_DISTANCE = 0.05;

const MAX_PIXEL_RATIO = 2;
const TAP_ROOM = 7;
const UP = new Vector3(0, 1, 0);
const TURNS = [0, 1, 2, 3].map((turn) => new Quaternion().setFromAxisAngle(UP, (-turn * Math.PI) / 2));

/** A white square with a dark edge. On each face of a block, it makes the ink lines. */
function edgeTexture(strength: number): CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 64;
	const context = canvas.getContext('2d')!;
	context.fillStyle = '#ffffff';
	context.fillRect(0, 0, 64, 64);
	context.strokeStyle = `rgb(20 26 20 / ${strength})`;
	context.lineWidth = 5;
	context.strokeRect(0, 0, 64, 64);
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;
}

/** Three steps of light and no smooth shading, like a comic. */
function toonSteps(): DataTexture {
	const texture = new DataTexture(new Uint8Array([120, 190, 255]), 3, 1, RedFormat);
	texture.minFilter = texture.magFilter = NearestFilter;
	texture.needsUpdate = true;
	return texture;
}

export class BaseScene {
	private readonly renderer: WebGLRenderer;
	private readonly scene = new Scene();
	private readonly camera = new PerspectiveCamera(FAR_VIEW.fov, 1, FAR_VIEW.near, 400);
	private readonly controls: OrbitControls;
	private readonly sun = new DirectionalLight('#ffffff', 2.3);
	private readonly blockMaterial = new MeshToonMaterial({ vertexColors: true, map: edgeTexture(0.62), gradientMap: toonSteps() });
	private readonly groundMaterial = new MeshLambertMaterial({ vertexColors: true, map: edgeTexture(0.16) });
	private readonly blocks = new Group();
	private readonly extras = new Group();
	private readonly ground: Mesh;
	private frame = 0;
	private plotSize = 0;
	/** What the last ground was made from, so an edit above the ground does not make it again. */
	private groundKey = '';
	private walk: number[] = [];
	private zombie: Mesh | null = null;
	/** The view to go back to after the player looked through their own eyes. */
	private viewBefore: View | null = null;

	constructor(canvas: HTMLCanvasElement, onPick?: (picked: Picked) => void) {
		this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = PCFShadowMap;
		this.renderer.shadowMap.autoUpdate = false;
		this.ground = new Mesh(new BufferGeometry(), this.groundMaterial);
		this.ground.receiveShadow = true;
		this.scene.add(new AmbientLight('#dfe8ff', 1.25), this.sun, this.sun.target, this.ground, this.blocks, this.extras);
		this.controls = new OrbitControls(this.camera, canvas);
		this.controls.maxPolarAngle = FAR_VIEW.maxPolarAngle;
		this.controls.minDistance = FAR_VIEW.minDistance;
		this.controls.maxDistance = 160;
		this.controls.addEventListener('change', () => this.draw());
		if (onPick) this.listenForTaps(canvas, onPick);
	}

	setSize(width: number, height: number) {
		if (!width || !height) return;
		this.renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, devicePixelRatio));
		this.renderer.setSize(width, height, false);
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();
		this.draw();
	}

	show(picture: ModelPicture) {
		const isNewPlot = picture.grid.size !== this.plotSize;
		this.plotSize = picture.grid.size;
		this.showGround(picture);
		this.showBlocks(picture);
		this.showExtras(picture);
		if (isNewPlot) this.placeSun();
		if (isNewPlot) this.frameBase(picture.grid);
		this.renderer.shadowMap.needsUpdate = true;
		this.draw();
	}

	/** Moves the camera so the whole base is in sight. */
	frameBase(grid: Grid, room = 1.02) {
		const bounds = boundsOf(grid);
		const half = grid.size / 2;
		const box = bounds
			? new Box3(new Vector3(bounds.x0 - half, Math.min(0, bounds.z0 - GROUND), bounds.y0 - half), new Vector3(bounds.x1 + 1 - half, bounds.z1 + 1 - GROUND, bounds.y1 + 1 - half))
			: new Box3(new Vector3(-half, 0, -half), new Vector3(half, 4, half));
		const middle = box.getCenter(new Vector3());
		const radius = Math.max(6, box.getSize(new Vector3()).length() / 2);
		const narrow = Math.min(1, this.camera.aspect);
		const distance = (radius / Math.sin((this.camera.fov * Math.PI) / 360) / narrow) * room;
		this.controls.target.copy(middle);
		this.camera.position.copy(middle).add(new Vector3(0.62, 0.5, 0.86).normalize().multiplyScalar(distance));
		this.controls.update();
		this.draw();
	}

	/** Looks from the eyes of the player to another cell. Null goes back to the view of the whole base. */
	lookFrom(eyes: { from: number; to: number } | null) {
		if (!eyes && !this.viewBefore) return;
		const { fov, near, rotateSpeed, maxPolarAngle, minDistance } = eyes ? EYE_VIEW : FAR_VIEW;
		const before = this.viewBefore ?? this.view;
		Object.assign(this.camera, { fov, near });
		this.camera.updateProjectionMatrix();
		Object.assign(this.controls, { rotateSpeed, maxPolarAngle, minDistance, enableZoom: !eyes, enablePan: !eyes });
		this.viewBefore = null;
		if (!eyes) {
			this.view = before;
			return;
		}
		const position = this.positionOf(eyes.from, EYE_HEIGHT);
		const way = this.positionOf(eyes.to, 1).sub(position).normalize();
		this.view = { target: position, position: position.clone().addScaledVector(way, -EYE_DISTANCE) };
		this.viewBefore = before;
	}

	/** Puts the zombie on its way: 2.5 is halfway from the third cell to the fourth. */
	walkTo(at: number) {
		if (!this.zombie || this.walk.length < 2) return;
		const from = Math.min(this.walk.length - 2, Math.floor(at));
		const [start, end] = [this.positionOf(this.walk[from]), this.positionOf(this.walk[from + 1])];
		this.zombie.position.lerpVectors(start, end, at - from);
		if (start.x !== end.x || start.z !== end.z) this.zombie.rotation.y = Math.atan2(start.x - end.x, start.z - end.z);
		this.draw();
	}

	get view(): View {
		return this.viewBefore ?? { position: this.camera.position.clone(), target: this.controls.target.clone() };
	}

	set view({ position, target }: View) {
		this.camera.position.copy(position);
		this.controls.target.copy(target);
		this.controls.update();
		this.draw();
	}

	draw() {
		if (this.frame) return;
		this.frame = requestAnimationFrame(() => this.drawNow());
	}

	private drawNow() {
		this.frame = 0;
		this.renderer.render(this.scene, this.camera);
	}

	/** A small still picture of a base. */
	takePicture(): string {
		cancelAnimationFrame(this.frame);
		this.drawNow();
		return this.renderer.domElement.toDataURL('image/png');
	}

	stop() {
		cancelAnimationFrame(this.frame);
		this.controls.dispose();
		empty(this.blocks);
		empty(this.extras);
		this.ground.geometry.dispose();
		this.renderer.dispose();
	}

	private placeSun() {
		const reach = this.plotSize * 0.75 + 6;
		this.sun.position.set(-this.plotSize * 0.55, this.plotSize * 1.1 + 20, this.plotSize * 0.7);
		this.sun.castShadow = true;
		this.sun.shadow.mapSize.set(2048, 2048);
		this.sun.shadow.bias = -0.0004;
		this.sun.shadow.normalBias = 0.06;
		Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: this.plotSize * 3 + 60 });
		this.sun.shadow.camera.updateProjectionMatrix();
	}

	private showGround({ grid, palette, top = LAYERS }: ModelPicture) {
		const dug = grid.cells.subarray(0, GROUND * grid.size * grid.size).join('');
		const key = `${grid.size} ${Math.min(top, GROUND)} ${palette.soil.join()} ${dug}`;
		if (key === this.groundKey) return;
		this.groundKey = key;
		this.ground.geometry.dispose();
		this.ground.geometry = groundGeometry(grid, top, palette.soil);
	}

	private positionOf(index: number, lift = 0): Vector3 {
		const { x, y, z } = spotOf(this.plotSize, index);
		const half = this.plotSize / 2;
		return new Vector3(x + 0.5 - half, z - GROUND + lift, y + 0.5 - half);
	}

	private showBlocks(picture: ModelPicture) {
		const { grid, top = LAYERS } = picture;
		empty(this.blocks);
		const groups = new Map<string, number[]>();
		const end = Math.min(LAYERS, top + 1) * grid.size * grid.size;
		for (let index = 0; index < end; index++) {
			const cell = grid.cells[index];
			if (!isThing(cell) || isBuriedIn(grid, index, end)) continue;
			const key = shapeKey(cell);
			const group = groups.get(key);
			if (group) group.push(index);
			else groups.set(key, [index]);
		}
		const place = new Matrix4();
		const size = new Vector3(1, 1, 1);
		const color = new Color();
		for (const [key, cells] of groups) {
			const mesh = new InstancedMesh(geometryOf(key), this.blockMaterial, cells.length);
			cells.forEach((index, position) => {
				mesh.setMatrixAt(position, place.compose(this.positionOf(index), TURNS[turnOf(grid.cells[index])], size));
				mesh.setColorAt(position, this.colorOf(picture, index, color));
			});
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.userData.cells = cells;
			this.blocks.add(mesh);
		}
	}

	private colorOf(picture: ModelPicture, index: number, color: Color): Color {
		const { grid, stage, materials, palette, holds, showsStability, bright, paint } = picture;
		const cell = grid.cells[index];
		const hold = holds?.[index] ?? HOLD.none;
		color.set(isBlock(cell) ? materials[materialOf(cell, stage)].color : FITTINGS[fittingOf(cell)].color);
		if (showsStability && hold) color.set(['', palette.held, palette.safe, palette.close, palette.falls][hold]);
		else if (hold === HOLD.falls) color.set(palette.falls);
		const painted = paint?.get(index);
		if (painted) color.set(painted);
		if (bright && !bright.has(index)) color.lerp(new Color(palette.paper), 0.72);
		return color;
	}

	private showExtras(picture: ModelPicture) {
		empty(this.extras);
		const { palette, layer, player, otherSpots = [], walk = [], routes = [], falls = [], ranges = [], ghosts = [] } = picture;
		if (layer !== null && layer !== undefined) this.extras.add(this.layerFrame(layer, palette.select));
		for (const route of routes) this.addRoute(route, palette);
		if (falls.length) this.extras.add(this.fallLines(falls, palette.landing));
		for (const { index, reach } of ranges) this.extras.add(this.rangeRing(index, reach, palette.select));
		if (player !== null && player !== undefined) this.addFigure(player, palette.player, false);
		for (const spot of otherSpots) this.addFigure(spot, OTHER_SPOT, false);
		this.walk = walk;
		this.zombie = walk.length ? this.addFigure(walk[0], '#8fae72', true) : null;
		this.walkTo(0);
		if (ghosts.length) this.addGhosts(ghosts);
	}

	private layerFrame(layer: number, color: string): Object3D {
		const half = this.plotSize / 2;
		const y = layer - GROUND + 0.02;
		return new LineLoop(lineGeometry([[-half, y, -half], [half, y, -half], [half, y, half], [-half, y, half]]), new LineBasicMaterial({ color }));
	}

	private addRoute({ cells, look }: RouteLine, palette: Palette) {
		const color = palette[ROUTE_COLORS[look]] as string;
		const points = cells.map((index) => this.positionOf(index, 0.55));
		if (points.length > 1) {
			const isThick = look === 'main' || look === 'new' || look === 'blind';
			const curve = new CatmullRomCurve3(points, false, 'catmullrom', 0.05);
			const tube = new TubeGeometry(curve, points.length * 3, isThick ? 0.17 : 0.09, 6);
			const outline = isThick ? new Mesh(new TubeGeometry(curve, points.length * 3, 0.25, 6), new MeshBasicMaterial({ color: '#1c0d10', side: BackSide })) : null;
			const line = new Mesh(tube, new MeshBasicMaterial({ color }));
			// The same line without depth, so the part behind a wall still shows a little.
			const behind = new Mesh(tube, new MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthTest: false }));
			this.extras.add(line, behind);
			if (outline) this.extras.add(outline);
			if (isThick) this.addArrows(points, color);
		}
	}

	private addArrows(points: Vector3[], color: string) {
		const cone = new ConeGeometry(0.42, 0.85, 8);
		const material = new MeshBasicMaterial({ color });
		for (let at = 3; at < points.length; at += 6) {
			const arrow = new Mesh(cone, material);
			arrow.position.copy(points[at]);
			arrow.quaternion.setFromUnitVectors(UP, new Vector3().subVectors(points[at], points[at - 1]).normalize());
			this.extras.add(arrow);
		}
	}

	private addFigure(index: number, color: string, isZombie: boolean): Mesh {
		const figure = new Mesh(figureGeometry(isZombie), new MeshToonMaterial({ vertexColors: true, color, gradientMap: this.blockMaterial.gradientMap }));
		figure.position.copy(this.positionOf(index));
		figure.castShadow = true;
		const outline = new Mesh(figure.geometry, new MeshBasicMaterial({ color: '#14100f', side: BackSide }));
		outline.scale.set(1.18, 1.05, 1.22);
		outline.position.y = -0.03;
		figure.add(outline);
		this.extras.add(figure);
		return figure;
	}

	/** One dashed line for each place where a zombie can fall. */
	private fallLines(falls: { from: number; to: number }[], color: string): Object3D {
		const points = falls.flatMap(({ from, to }) => {
			const end = this.positionOf(to, 0.1);
			return [new Vector3(end.x, this.positionOf(from, 0.6).y, end.z), end];
		});
		const lines = new LineSegments(new BufferGeometry().setFromPoints(points), new LineDashedMaterial({ color, dashSize: 0.45, gapSize: 0.3 }));
		lines.computeLineDistances();
		return lines;
	}

	private rangeRing(index: number, reach: number, color: string): Object3D {
		const middle = this.positionOf(index, 0.6);
		const points: [number, number, number][] = [];
		for (let step = 0; step < 64; step++) {
			const angle = (step / 64) * Math.PI * 2;
			points.push([middle.x + Math.cos(angle) * reach, middle.y, middle.z + Math.sin(angle) * reach]);
		}
		return new LineLoop(lineGeometry(points), new LineBasicMaterial({ color }));
	}

	private addGhosts(ghosts: { index: number; color: string }[]) {
		const mesh = new InstancedMesh(new BoxGeometry(1.02, 1.02, 1.02), new MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide }), ghosts.length);
		const place = new Matrix4();
		const tint = new Color();
		ghosts.forEach(({ index, color }, position) => {
			mesh.setMatrixAt(position, place.setPosition(this.positionOf(index, 0.5)));
			mesh.setColorAt(position, tint.set(color));
		});
		this.extras.add(mesh);
	}

	/** A tap picks a block. A drag turns the view. */
	private listenForTaps(canvas: HTMLCanvasElement, onPick: (picked: Picked) => void) {
		let start: { x: number; y: number } | null = null;
		canvas.addEventListener('pointerdown', (event) => (start = event.isPrimary ? { x: event.clientX, y: event.clientY } : null));
		canvas.addEventListener('pointerup', (event) => {
			if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_ROOM) return;
			const picked = this.pickAt(canvas, event.clientX, event.clientY);
			if (picked) onPick(picked);
		});
	}

	private pickAt(canvas: HTMLCanvasElement, clientX: number, clientY: number): Picked | null {
		const box = canvas.getBoundingClientRect();
		const ray = new Raycaster();
		ray.setFromCamera(new Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), this.camera);
		const [hit] = ray.intersectObjects(this.blocks.children, false);
		if (!hit || hit.instanceId === undefined) return null;
		return { index: (hit.object.userData.cells as number[])[hit.instanceId], isTop: (hit.face?.normal.y ?? 0) > 0.5 };
	}
}

const lineGeometry = (points: [number, number, number][]): BufferGeometry => new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points.flat(), 3));

/** A full block with full blocks on all sides cannot be seen, so it is not drawn. */
function isBuriedIn(grid: Grid, index: number, end: number): boolean {
	const { size } = grid;
	const layer = size * size;
	const { x, y } = spotOf(size, index);
	if (x === 0 || y === 0 || x === size - 1 || y === size - 1 || index + layer >= end) return false;
	const isFull = (other: number) => other >= 0 && ((isBlock(grid.cells[other]) && shapeOf(grid.cells[other]) === 0) || isEarth(grid, other));
	return isFull(index) && [1, -1, size, -size, layer, -layer].every((step) => isFull(index + step));
}

/** Takes everything out of a group and gives its memory back. The shapes of blocks stay, they are used again. */
function empty(group: Group) {
	const kept = group.children.filter((child) => child instanceof InstancedMesh && child.userData.cells);
	group.traverse((child) => {
		if (child instanceof InstancedMesh) child.dispose();
		const drawn = child as Partial<Mesh>;
		if (kept.includes(child) || !drawn.geometry) return;
		drawn.geometry.dispose();
		for (const material of [drawn.material].flat()) material?.dispose();
	});
	group.clear();
}
