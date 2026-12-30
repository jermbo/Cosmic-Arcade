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
	FrontSide,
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
	RedFormat,
	RingGeometry,
	Scene,
	SphereGeometry,
	SRGBColorSpace,
	TubeGeometry,
	Vector3,
	WebGLRenderer,
} from 'three';
import { FITTINGS } from '../config/blocks.ts';
import type { Material } from '../config/blocks.ts';
import { hitOf } from '../engine/aim.ts';
import type { Ray } from '../engine/aim.ts';
import { fittingOf, isBlock, isThing, materialOf, shapeOf } from '../engine/cell.ts';
import type { Stage } from '../engine/cell.ts';
import { boundsOf, GROUND, indexOf, isEarth, isInside, LAYERS, spotOf } from '../engine/grid.ts';
import type { Box, Grid } from '../engine/grid.ts';
import { HOLD } from '../engine/stability.ts';
import { EYE_HEIGHT } from '../engine/sight.ts';
import { OTHER_SPOT, ROUTE_COLORS } from '../map/map-painter.ts';
import type { RouteLine } from '../map/map-painter.ts';
import type { Palette } from '../map/palette.ts';
import { CameraRig, CORNER, LONG_FLIGHT } from './camera-rig.ts';
import type { Target, View } from './camera-rig.ts';
import { figureGeometry, geometryOf, rotationOf, shapeKey } from './geometry.ts';
import { groundGeometry } from './ground.ts';
import { listenToTaps } from './scene-input.ts';
import type { ScreenPoint } from './scene-input.ts';
import { SwingDoor } from './swing-door.ts';

export interface ModelPicture {
	grid: Grid;
	stage: Stage;
	materials: Material[];
	palette: Palette;
	/** The highest layer to show. */
	top?: number;
	/** The layer that is open. It gets a frame. */
	layer?: number | null;
	/** Draws the cells of the open layer too, for a tap in the air. */
	showsLayerGrid?: boolean;
	holds?: Uint8Array | null;
	showsStability?: boolean;
	/** The cells of the open step. All others are pale. */
	bright?: ReadonlySet<number> | null;
	/** Cells that get another color. */
	paint?: ReadonlyMap<number, string>;
	/** See-through boxes: what is gone, or what changes. */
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

/** What the next tap does with these cells: it puts them there, takes them out, or marks them. */
export interface Aim {
	cells: ReadonlyMap<number, number>;
	look: 'build' | 'erase' | 'select';
}

/** The camera for the whole base, and for the eyes of the player. */
const FAR_VIEW = { fov: 38, near: 0.2 };
const EYE_VIEW = { fov: 72, near: 0.05 };
/** After a walk, the camera looks down on the place where the player stood. */
const OUTSIDE_PITCH = -0.55;
/** On a narrow screen, the eyes see more up and down, so that they see enough to the sides. */
const WIDEST_EYES = 88;
const eyesFor = (aspect: number): number => (2 * Math.atan(0.46 / aspect) * 180) / Math.PI;
/** The largest plot must fit on a narrow phone. */
const FARTHEST = 700;

const MAX_PIXEL_RATIO = 2;
const UP = new Vector3(0, 1, 0);
/** A planned block is a little smaller than its cell, so its sides do not flicker against its neighbors. */
const PLANNED_SIZE = new Vector3(0.985, 0.985, 0.985);
const FULL_SIZE = new Vector3(1, 1, 1);
const ERASE_COLOR = '#e5352b';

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

type RayInScene = { origin: Vector3; direction: Vector3 };

export class BaseScene {
	private readonly renderer: WebGLRenderer;
	/** The Build view puts its handles in here, and moves the camera. */
	readonly scene = new Scene();
	readonly camera = new PerspectiveCamera(FAR_VIEW.fov, 1, FAR_VIEW.near, FARTHEST);
	readonly rig: CameraRig;
	/** The camera moved. */
	onMove = () => {};
	private readonly sun = new DirectionalLight('#ffffff', 2.3);
	/** The shadow comes from the side that the sun sees. So a ceiling has no stripes when the player stands under it. */
	private readonly blockMaterial = new MeshToonMaterial({ vertexColors: true, map: edgeTexture(0.62), gradientMap: toonSteps(), shadowSide: FrontSide });
	private readonly groundMaterial = new MeshLambertMaterial({ vertexColors: true, map: edgeTexture(0.16) });
	private readonly plannedMaterial = new MeshToonMaterial({ vertexColors: true, map: this.blockMaterial.map, gradientMap: this.blockMaterial.gradientMap, transparent: true, opacity: 0.62, depthWrite: false });
	private readonly blocks = new Group();
	private readonly extras = new Group();
	private readonly aimed = new Group();
	private readonly ground: Mesh;
	/** The point that the view turns around. */
	private readonly pivot = pivotMark();
	private frame = 0;
	private glide = 0;
	private isStopped = false;
	plotSize = 0;
	/** What the last ground was made from, so an edit above the ground does not make it again. */
	private groundKey = '';
	private walk: number[] = [];
	private zombie: Mesh | null = null;
	/** The view to go back to after the player looked through their own eyes. */
	private viewBefore: View | null = null;
	/** From 0, the lens for the whole base, to 1, the lens for the eyes. It goes to its goal in the time of a flight. */
	private lens = { now: 0, goal: 0 };
	/** The person who shows where the next click puts the player. */
	private stand: Mesh | null = null;
	/** The place that the player walks to by themselves. */
	private readonly goalMark = goalRing();
	private picture: ModelPicture | null = null;
	/** The doors that swing now. They are not in the mesh of all doors. */
	private readonly doorsOut = new Set<number>();
	private stopInput = () => {};

	/** `tap` gets the line from the eye through the finger. The Build view listens to the pointer itself. */
	constructor(canvas: HTMLCanvasElement, tap?: (ray: Ray) => void) {
		this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = PCFShadowMap;
		this.renderer.shadowMap.autoUpdate = false;
		this.ground = new Mesh(new BufferGeometry(), this.groundMaterial);
		this.ground.receiveShadow = true;
		this.scene.add(new AmbientLight('#dfe8ff', 1.25), this.sun, this.sun.target, this.ground, this.blocks, this.extras, this.aimed, this.pivot, this.goalMark);
		this.rig = new CameraRig(this.camera, { hit: (ray) => this.hit(ray), middle: () => this.boxOfBase().getCenter(new Vector3()), groundAt: (x, z) => this.groundAt(x, z), farthest: () => this.plotSize * 4 + 40 });
		this.rig.isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.rig.onMove = () => {
			this.onMove();
			this.draw();
		};
		this.rig.onStart = () => this.startGlide();
		if (tap) this.stopInput = listenToTaps(canvas, (point) => tap(this.rayOf(point)));
	}

	setSize(width: number, height: number) {
		if (!width || !height) return;
		this.renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, devicePixelRatio));
		this.renderer.setSize(width, height, false);
		this.camera.aspect = width / height;
		this.fitLens();
		this.draw();
	}

	show(picture: ModelPicture) {
		const isNewPlot = picture.grid.size !== this.plotSize;
		this.plotSize = picture.grid.size;
		this.picture = picture;
		this.showGround(picture);
		this.showBlocks(picture);
		this.showExtras(picture);
		if (isNewPlot) this.placeSun();
		if (isNewPlot) this.frameBase();
		this.renderer.shadowMap.needsUpdate = true;
		this.draw();
	}

	/** Shows what the next tap does. Null shows nothing. */
	showAim(aim: Aim | null) {
		empty(this.aimed);
		if (aim && this.picture) {
			const color = aim.look === 'erase' ? ERASE_COLOR : this.picture.palette.select;
			if (aim.look === 'build') this.addPlanned(this.aimed, aim.cells, this.picture);
			else this.addGhosts(this.aimed, [...aim.cells.keys()].map((index) => ({ index, color })));
		}
		this.draw();
	}

	// ---------- The camera

	/** Shows the whole base from the front corner. */
	frameBase({ room = 1.02, isFlying = false } = {}) {
		const view = this.viewOf(this.boxOfBase(), CORNER.yaw, CORNER.pitch, room);
		if (isFlying) this.rig.flyTo(view);
		else this.rig.view = view;
	}

	/** Goes to one part, and keeps the angle. */
	frameBox({ x0, y0, z0, x1, y1, z1 }: Box) {
		const half = this.plotSize / 2;
		const box = new Box3(new Vector3(x0 - half, z0 - GROUND, y0 - half), new Vector3(x1 + 1 - half, z1 + 1 - GROUND, y1 + 1 - half));
		const { yaw, pitch } = this.rig.view;
		this.rig.flyTo(this.viewOf(box, yaw, pitch, 1.5));
	}

	private boxOfBase(): Box3 {
		const half = this.plotSize / 2;
		const bounds = this.picture && boundsOf(this.picture.grid);
		if (!bounds) return new Box3(new Vector3(-half, 0, -half), new Vector3(half, 4, half));
		return new Box3(new Vector3(bounds.x0 - half, Math.min(0, bounds.z0 - GROUND), bounds.y0 - half), new Vector3(bounds.x1 + 1 - half, bounds.z1 + 1 - GROUND, bounds.y1 + 1 - half));
	}

	private viewOf(box: Box3, yaw: number, pitch: number, room: number): View {
		const radius = Math.max(4, box.getSize(new Vector3()).length() / 2);
		const distance = (radius / Math.sin((this.camera.fov * Math.PI) / 360) / Math.min(1, this.camera.aspect)) * room;
		const back = new Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
		return { position: box.getCenter(new Vector3()).addScaledVector(back, distance), yaw, pitch };
	}

	/** The first block on a line, or the ground. */
	private hit({ origin, direction }: RayInScene): Target | null {
		if (!this.picture) return null;
		const { grid, top } = this.picture;
		const found = hitOf(grid, this.toBlocks(origin, direction), top);
		if (!found) return null;
		const away = this.positionOf(found.index, 0.5).sub(origin).dot(direction);
		return away > 0 ? { point: origin.clone().addScaledVector(direction, away), isWall: found.side[2] === 0 } : null;
	}

	/** The height of the ground here. It is lower in a pit. */
	private groundAt(x: number, z: number): number {
		if (!this.picture) return 0;
		const { grid, top = LAYERS } = this.picture;
		const half = this.plotSize / 2;
		const [column, row] = [Math.floor(x + half), Math.floor(z + half)];
		if (!isInside(grid.size, column, row, 0)) return 0;
		let level = Math.min(GROUND, top + 1);
		while (level > 0 && !isEarth(grid, indexOf(grid.size, column, row, level - 1))) level--;
		return level - GROUND;
	}

	/** Draws while the camera moves by itself. */
	private startGlide() {
		if (this.glide || this.isStopped) return;
		let before = performance.now();
		const step = (now: number) => {
			const seconds = Math.max(0.004, Math.min(0.05, (now - before) / 1000));
			before = now;
			const isFlying = this.rig.step(seconds);
			const isZooming = this.stepLens(seconds);
			this.glide = isFlying || isZooming ? requestAnimationFrame(step) : 0;
		};
		this.glide = requestAnimationFrame(step);
	}

	/** Shows what the view turns around. Null hides it. */
	showPivot(point: Vector3 | null) {
		this.pivot.visible = point !== null;
		if (point) {
			this.pivot.position.copy(point);
			this.pivot.scale.setScalar(this.camera.position.distanceTo(point) * 0.006);
		}
		this.draw();
	}

	/** Looks from the eyes of the player to another cell. Null goes back to the view of the whole base. */
	lookFrom(eyes: { from: number; to: number } | null) {
		if (!eyes) return this.closeEyes();
		const position = this.positionOf(eyes.from, EYE_HEIGHT);
		const way = this.positionOf(eyes.to, 1).sub(position).normalize();
		this.openEyes({ position, yaw: Math.atan2(-way.x, -way.z), pitch: Math.asin(way.y) });
	}

	/** The camera goes to the eyes of the player. It keeps the view of the whole base for later. */
	openEyes(view: View, isSlow = false) {
		this.viewBefore = this.view;
		this.rig.isStanding = true;
		this.turnLens(1, isSlow);
		this.rig.view = view;
	}

	/** Back to the view of before, or out to a place, so that it is in the middle of the screen. */
	closeEyes(place?: Vector3) {
		if (!this.viewBefore) return;
		const before = this.viewBefore;
		this.viewBefore = null;
		this.rig.isStanding = false;
		this.turnLens(0, place !== undefined);
		if (place) this.rig.flyTo(this.viewOf(new Box3(place, place), this.rig.view.yaw, OUTSIDE_PITCH, 1.25), LONG_FLIGHT);
		else this.rig.view = before;
	}

	private turnLens(goal: number, isSlow: boolean) {
		this.lens.goal = goal;
		if (isSlow && !this.rig.isCalm) this.startGlide();
		else this.lens.now = goal;
		this.fitLens();
	}

	/** True while it turns. */
	private stepLens(seconds: number): boolean {
		const { now, goal } = this.lens;
		if (now === goal) return false;
		const by = seconds / LONG_FLIGHT;
		this.lens.now = goal > now ? Math.min(goal, now + by) : Math.max(goal, now - by);
		this.fitLens();
		this.draw();
		return true;
	}

	private fitLens() {
		const part = 1 - (1 - this.lens.now) ** 2;
		const eyes = Math.min(WIDEST_EYES, Math.max(EYE_VIEW.fov, eyesFor(this.camera.aspect)));
		this.camera.near = this.lens.now ? EYE_VIEW.near : FAR_VIEW.near;
		this.camera.fov = FAR_VIEW.fov + (eyes - FAR_VIEW.fov) * part;
		this.camera.updateProjectionMatrix();
	}

	// ---------- Marks for walk mode

	/** Shows a person in a cell. Null hides it. */
	showStand(index: number | null) {
		if (index !== null && !this.stand) {
			this.stand = this.figure(this.picture!.palette.player, false);
			this.scene.add(this.stand);
		}
		if (!this.stand) return;
		this.stand.visible = index !== null;
		if (index !== null) this.stand.position.copy(this.positionOf(index));
		this.draw();
	}

	/** A ring on the floor of a cell. Null hides it. */
	showGoal(index: number | null) {
		this.goalMark.visible = index !== null;
		if (index !== null) this.goalMark.position.copy(this.positionOf(index, 0.04));
		this.draw();
	}

	// ---------- Doors

	/** Takes a door out of the wall, so that it can swing. `from` is where the player stands. */
	takeDoorOut(cells: number[], from: Vector3): SwingDoor {
		const picture = this.picture!;
		const pieces = cells.map((index) => ({ cell: picture.grid.cells[index], place: this.positionOf(index, 0.5), color: this.colorOf(picture, index, new Color()).clone() }));
		const door = new SwingDoor(pieces, this.blockMaterial, from);
		for (const index of cells) this.doorsOut.add(index);
		this.scene.add(door.group);
		this.showBlocks(picture);
		return door;
	}

	putDoorBack(cells: number[], door: SwingDoor) {
		door.stop();
		for (const index of cells) this.doorsOut.delete(index);
		if (this.picture) this.showBlocks(this.picture);
		this.renderer.shadowMap.needsUpdate = true;
		this.draw();
	}

	/** The view of the whole base, also while the player looks through their own eyes. */
	get view(): View {
		return this.viewBefore ?? this.rig.goal;
	}

	set view(view: View) {
		this.rig.view = view;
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

	draw() {
		if (this.frame || this.isStopped) return;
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
		this.isStopped = true;
		cancelAnimationFrame(this.frame);
		cancelAnimationFrame(this.glide);
		this.stopInput();
		empty(this.blocks);
		empty(this.extras);
		empty(this.aimed);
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
		const shown = new Map<number, number>();
		const end = Math.min(LAYERS, top + 1) * grid.size * grid.size;
		for (let index = 0; index < end; index++) {
			const cell = grid.cells[index];
			if (isThing(cell) && !this.doorsOut.has(index) && !isBuriedIn(grid, index, end)) shown.set(index, cell);
		}
		for (const mesh of this.meshesOf(shown, this.blockMaterial, FULL_SIZE, (index, color) => this.colorOf(picture, index, color))) {
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			this.blocks.add(mesh);
		}
	}

	/** One mesh for each shape. It draws all its blocks at once. */
	private meshesOf(cells: ReadonlyMap<number, number>, material: MeshToonMaterial, size: Vector3, colorAt: (index: number, color: Color) => Color): InstancedMesh[] {
		const groups = new Map<string, number[]>();
		for (const [index, cell] of cells) {
			const key = shapeKey(cell);
			const group = groups.get(key);
			if (group) group.push(index);
			else groups.set(key, [index]);
		}
		const place = new Matrix4();
		const color = new Color();
		return [...groups.values()].map((group) => {
			const mesh = new InstancedMesh(geometryOf(cells.get(group[0])!), material, group.length);
			group.forEach((index, position) => {
				mesh.setMatrixAt(position, place.compose(this.positionOf(index, 0.5), rotationOf(cells.get(index)!), size));
				mesh.setColorAt(position, colorAt(index, color));
			});
			mesh.userData.isShared = true;
			return mesh;
		});
	}

	/** Blocks in their own shape and color, but see-through. A cell without a block becomes a box: air or earth. */
	private addPlanned(group: Group, cells: ReadonlyMap<number, number>, { materials, stage, palette }: ModelPicture) {
		const things = new Map([...cells].filter(([, cell]) => isThing(cell)));
		const colorAt = (index: number, color: Color) => {
			const cell = things.get(index)!;
			return color.set(isBlock(cell) ? materials[materialOf(cell, stage)].color : FITTINGS[fittingOf(cell)].color);
		};
		for (const mesh of this.meshesOf(things, this.plannedMaterial, PLANNED_SIZE, colorAt)) group.add(mesh);
		const empties = [...cells.keys()].filter((index) => !things.has(index));
		if (empties.length) this.addGhosts(group, empties.map((index) => ({ index, color: palette.soil[1] })));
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
		if (layer !== null && layer !== undefined) this.extras.add(this.layerFrame(layer, palette.select, picture.showsLayerGrid));
		for (const route of routes) this.addRoute(route, palette);
		if (falls.length) this.extras.add(this.fallLines(falls, palette.landing));
		for (const { index, reach } of ranges) this.extras.add(this.rangeRing(index, reach, palette.select));
		if (player !== null && player !== undefined) this.addFigure(player, palette.player, false);
		for (const spot of otherSpots) this.addFigure(spot, OTHER_SPOT, false);
		this.walk = walk;
		this.zombie = walk.length ? this.addFigure(walk[0], '#8fae72', true) : null;
		this.walkTo(0);
		if (ghosts.length) this.addGhosts(this.extras, ghosts);
	}

	private layerFrame(layer: number, color: string, hasGrid = false): Object3D {
		const half = this.plotSize / 2;
		const y = layer - GROUND + 0.02;
		const frame = new Group();
		frame.add(new LineLoop(lineGeometry([[-half, y, -half], [half, y, -half], [half, y, half], [-half, y, half]]), new LineBasicMaterial({ color })));
		if (!hasGrid) return frame;
		const lines = Array.from({ length: this.plotSize - 1 }, (_, at) => at + 1 - half).flatMap((shift): [number, number, number][] => [[shift, y, -half], [shift, y, half], [-half, y, shift], [half, y, shift]]);
		frame.add(new LineSegments(lineGeometry(lines), new LineBasicMaterial({ color, transparent: true, opacity: 0.35 })));
		return frame;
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
		const figure = this.figure(color, isZombie);
		figure.position.copy(this.positionOf(index));
		this.extras.add(figure);
		return figure;
	}

	private figure(color: string, isZombie: boolean): Mesh {
		const figure = new Mesh(figureGeometry(isZombie), new MeshToonMaterial({ vertexColors: true, color, gradientMap: this.blockMaterial.gradientMap }));
		figure.castShadow = true;
		const outline = new Mesh(figure.geometry, new MeshBasicMaterial({ color: '#14100f', side: BackSide }));
		outline.scale.set(1.18, 1.05, 1.22);
		outline.position.y = -0.03;
		return figure.add(outline);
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

	private addGhosts(group: Group, ghosts: { index: number; color: string }[]) {
		const mesh = new InstancedMesh(new BoxGeometry(1.02, 1.02, 1.02), new MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide }), ghosts.length);
		const place = new Matrix4();
		const tint = new Color();
		ghosts.forEach(({ index, color }, position) => {
			mesh.setMatrixAt(position, place.setPosition(this.positionOf(index, 0.5)));
			mesh.setColorAt(position, tint.set(color));
		});
		group.add(mesh);
	}

	/** The line from the eye through a point of the screen, in blocks as on the plan. */
	rayOf(point: ScreenPoint): Ray {
		const { origin, direction } = this.rig.rayAt(point);
		return this.toBlocks(origin, direction);
	}

	private toBlocks(origin: Vector3, direction: Vector3): Ray {
		const half = this.plotSize / 2;
		return { from: [origin.x + half, origin.z + half, origin.y + GROUND], way: [direction.x, direction.z, direction.y] };
	}
}

/** A small white ball with a dark edge. It shows through walls. */
function pivotMark(): Mesh {
	const ball = new SphereGeometry(1, 20, 14);
	const mark = new Mesh(ball, new MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }));
	const edge = new Mesh(ball, new MeshBasicMaterial({ color: '#14180f', depthTest: false, transparent: true, side: BackSide }));
	edge.scale.setScalar(1.45);
	edge.renderOrder = 13;
	mark.renderOrder = 14;
	mark.visible = false;
	return mark.add(edge);
}

function goalRing(): Mesh {
	const ring = new Mesh(new RingGeometry(0.22, 0.36, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#c8f03c', transparent: true, depthTest: false }));
	ring.renderOrder = 12;
	ring.visible = false;
	return ring;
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

/** Takes everything out of a group and gives its memory back. The shapes and the colors of blocks stay, they are used again. */
function empty(group: Group) {
	group.traverse((child) => {
		if (child instanceof InstancedMesh) child.dispose();
		const drawn = child as Partial<Mesh>;
		if (child.userData.isShared || !drawn.geometry) return;
		drawn.geometry.dispose();
		for (const material of [drawn.material].flat()) material?.dispose();
	});
	group.clear();
}
