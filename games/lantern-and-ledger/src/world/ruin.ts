/** The ruin on the screen: the rooms round the player, the way they walk, and the light. */
import * as THREE from 'three';
import type { Heading } from '../core/compass.ts';
import type { Room } from '../core/dungeon.ts';
import { neighbour, type Dungeon } from '../core/dungeon.ts';
import type { ItemId } from '../core/items.ts';
import type { MoveKind } from '../core/monsters.ts';
import { chanceHere, feelsDraught, type Run } from '../core/run.ts';
import { createBeam, createDust, type Dust } from './air.ts';
import { Bursts, BURSTS } from './bursts.ts';
import { createFoeMaker } from './foes.ts';
import { holdLantern } from './held-lantern.ts';
import type { MakeItem } from './item-models.ts';
import { FLAME_COLOR, flicker } from './lantern.ts';
import type { Materials } from './materials.ts';
import { createPieces, PITCH } from './pieces.ts';
import type { Glance, Place } from './place.ts';
import { createRoomView, forwardOf, middleOf, type RoomView } from './room-view.ts';

const FOG = '#0a1719';
const EYE_HEIGHT = 1.62;
const WALK_SECONDS = 0.8;
/** How far the player stands back from the middle of the room, by what is in front. */
const STAND_BACK = { walk: 2.5, chest: 0.55, shrine: 1.5, search: 1.7, home: 1.9, fight: 2.7 } as const;
const FIND_SECONDS = 1.25;

export interface Ruin extends Place {
	enter(run: Run): void;
	/** Follows the player to the room the rules put them in. */
	walk(): void;
	bump(): void;
	openDoor(heading: Heading): void;
	openChest(): void;
	pray(): void;
	showFind(item: ItemId): void;
	showMove(move?: MoveKind): void;
	foeStrikes(amount: number): void;
	foeIsHit(isBig: boolean): void;
	foeFalls(): void;
	flare(): void;
	readonly isBusy: boolean;
}

export function createRuin(materials: Materials, makeItem: MakeItem): Ruin {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(FOG);
	scene.fog = new THREE.FogExp2(FOG, 0.075);
	const pieces = createPieces(materials);
	const makeFoe = createFoeMaker(materials);
	const lantern = holdLantern(scene, materials);
	const lights = createLights(scene);
	const air = createAir(scene);
	const bursts = new Bursts();
	scene.add(bursts.mesh);

	let run: Run | undefined;
	let views = new Map<number, RoomView>();
	let walk = { from: new THREE.Vector3(), to: new THREE.Vector3(), done: 1 };
	let standBack: number = STAND_BACK.walk;
	let shake = 0;
	let nudge = 0;
	let isMoving = false;
	const finds: { model: THREE.Group; age: number }[] = [];

	const viewOf = (dungeon: Dungeon, room: Room) => {
		let view = views.get(room.id);
		if (!view) {
			view = createRoomView(dungeon, room, pieces, makeFoe);
			views.set(room.id, view);
			scene.add(view.object);
		}
		return view;
	};
	const here = () => viewOf(run!.dungeon, run!.room);

	/** Only the room you are in, the one you left, and the rooms you can look into. */
	const showNearRooms = () => {
		const { dungeon, room, cameFrom } = run!;
		const near = new Set<Room>([room, ...(walk.done < 1 ? [cameFrom] : [])]);
		for (const heading of [0, 1, 2, 3] as const) {
			const next = room.walls[heading] === 'arch' && neighbour(dungeon, room, heading);
			if (next) near.add(next);
		}
		for (const view of views.values()) view.object.visible = false;
		for (const next of near) viewOf(dungeon, next).object.visible = true;
	};

	const facePoint = (camera: THREE.PerspectiveCamera, forward: number, height: number) =>
		camera.position.clone().add(forwardOf(camera.rotation.y).multiplyScalar(forward)).setY(height);
	let lastCamera: THREE.PerspectiveCamera | undefined;
	const burstAtFoe = (look: (typeof BURSTS)[keyof typeof BURSTS], height = 1.35) => {
		if (lastCamera) bursts.throw(facePoint(lastCamera, STAND_BACK.fight - 0.45, height), look);
	};

	return {
		scene,
		exposure: 1.15,
		glow: 0.42,
		fieldOfView: (aspect) => (aspect < 0.7 ? 82 : aspect < 1 ? 74 : THREE.MathUtils.clamp(70 - (aspect - 1) * 9, 54, 70)),
		get isBusy() { return isMoving || bursts.isBusy || finds.length > 0 || shake > 0; },

		enter(next) {
			for (const { object } of views.values()) scene.remove(object);
			views = new Map();
			run = next;
			const middle = middleOf(next.room);
			walk = { from: middle, to: middle.clone(), done: 1 };
			showNearRooms();
		},
		walk() {
			walk = { from: walk.from.clone().lerp(walk.to, smooth(walk.done)), to: middleOf(run!.room), done: 0 };
			showNearRooms();
		},
		bump: () => { nudge = 1; },
		openDoor(heading) {
			const behind = neighbour(run!.dungeon, run!.room, heading)!;
			here().changeWall(heading);
			viewOf(run!.dungeon, behind).changeWall(((heading + 2) % 4) as Heading);
			showNearRooms();
			shake = 0.6;
			if (lastCamera) for (const height of [0.5, 1.4, 2.3]) bursts.throw(facePoint(lastCamera, 4.6, height), BURSTS.dust);
		},
		openChest: () => here().openChest(),
		pray() {
			here().lightCandles();
			if (lastCamera) bursts.throw(facePoint(lastCamera, 3.6, 0.7), BURSTS.embers);
		},
		showFind(item) {
			const model = makeItem(item);
			model.visible = false;
			scene.add(model);
			finds.push({ model, age: -finds.length * FIND_SECONDS * 0.55 });
		},
		showMove: (move) => here().foe?.prepare(move),
		foeStrikes(amount) {
			here().foe?.lunge();
			shake = Math.min(1, 0.15 + amount * 0.09);
		},
		foeIsHit(isBig) {
			here().foe?.flinch();
			burstAtFoe(isBig ? BURSTS.bigSparks : BURSTS.sparks);
		},
		foeFalls() {
			here().foe?.fall();
			burstAtFoe(BURSTS.dust, 0.9);
			burstAtFoe(BURSTS.cold, 1.4);
		},
		flare() {
			lantern.flare();
			burstAtFoe(BURSTS.embers, 1.5);
		},

		update(camera, glance, time, seconds) {
			if (!run) return;
			lastCamera = camera;
			const wantedBack = STAND_BACK[run.fight ? 'fight' : chanceHere(run)];
			standBack += (wantedBack - standBack) * (1 - Math.exp(-5 * seconds));
			isMoving = walk.done < 1 || Math.abs(wantedBack - standBack) > 0.005;
			if (walk.done < 1) {
				walk.done = Math.min(1, walk.done + seconds / WALK_SECONDS);
				if (walk.done === 1) showNearRooms();
			}
			shake = Math.max(0, shake - seconds * 2.2);
			nudge = Math.max(0, nudge - seconds * 4);
			placeCamera(camera, glance, walk, { standBack: standBack - Math.sin(nudge * Math.PI) * 0.28, shake, time });

			lantern.oil = run.oil / run.fullOil;
			lantern.draught = feelsDraught(run) && !run.fight ? 0.85 : run.fight?.move.kind === 'douse' ? 0.6 : 0;
			lantern.isNear = Boolean(run.fight);
			lantern.follow(camera, glance.heading + glance.aside, time, seconds);
			for (const view of views.values()) if (view.object.visible) isMoving = view.update(glance.heading, time, seconds) || isMoving;
			lights.follow(run, here(), glance.heading, time, seconds);
			air.follow(run.room, walk.to, time);
			bursts.update(seconds);
			moveFinds(finds, scene, camera, seconds);
		},
	};
}

const smooth = (done: number) => done * done * (3 - 2 * done);

interface Stance {
	standBack: number;
	shake: number;
	time: number;
}

function placeCamera(camera: THREE.PerspectiveCamera, glance: Glance, walk: { from: THREE.Vector3; to: THREE.Vector3; done: number }, { standBack, shake, time }: Stance) {
	const done = smooth(walk.done);
	const stride = Math.sin(walk.done * Math.PI * 4) * Math.sin(walk.done * Math.PI);
	const jolt = () => (Math.random() - 0.5) * shake * 0.09;
	camera.position.copy(walk.from).lerp(walk.to, done).addScaledVector(forwardOf(glance.heading), -standBack);
	camera.position.x += jolt();
	camera.position.z += jolt();
	camera.position.y = EYE_HEIGHT + Math.sin(time * 1.1) * 0.008 + stride * 0.045 + jolt();
	camera.rotation.set(glance.up - 0.02, glance.heading + glance.aside, stride * 0.006 + jolt() * 0.3, 'YXZ');
	camera.updateMatrixWorld();
}

/** A found thing rises in front of you, turns once, and drops into the bag. */
function moveFinds(finds: { model: THREE.Group; age: number }[], scene: THREE.Scene, camera: THREE.PerspectiveCamera, seconds: number) {
	for (const find of [...finds]) {
		find.age += seconds;
		const place = find.age / FIND_SECONDS;
		find.model.visible = place > 0;
		const rise = Math.min(1, place * 3.2);
		const drop = Math.max(0, (place - 0.72) / 0.28);
		const height = -0.42 + (1 - (1 - rise) ** 3) * 0.33 - drop ** 2 * 0.6;
		find.model.position.copy(camera.localToWorld(new THREE.Vector3(-0.04, height, -0.95)));
		find.model.rotation.set(0.2, camera.rotation.y + place * 3.4 - 0.9, 0);
		find.model.scale.setScalar(Math.max(0.01, 0.8 * Math.min(1, place * 5)));
		if (place < 1) continue;
		scene.remove(find.model);
		finds.splice(finds.indexOf(find), 1);
	}
}

/** Three lights that go where they are needed, so the count never changes. */
function createLights(scene: THREE.Scene) {
	scene.add(new THREE.HemisphereLight('#5c8a92', '#151a1c', 0.62));
	const daylight = new THREE.SpotLight('#b5dde0', 0, 16, 0.27, 0.8, 2);
	daylight.castShadow = true;
	daylight.shadow.mapSize.set(1024, 1024);
	daylight.shadow.normalBias = 0.03;
	// The sun does not move, so its shadow is drawn once for each room.
	daylight.shadow.autoUpdate = false;
	const cold = new THREE.PointLight('#7cc3c9', 0, 9, 1.8);
	const candle = new THREE.PointLight(FLAME_COLOR, 0, 5, 1.8);
	scene.add(daylight, daylight.target, cold, candle);
	let litRoom = -1;

	return {
		follow(run: Run, view: RoomView, heading: number, time: number, seconds: number) {
			const { room, fight } = run;
			const ease = 1 - Math.exp(-5 * seconds);
			const toward = (light: THREE.Light, wanted: number) => { light.intensity += (wanted - light.intensity) * ease; };
			if (litRoom !== room.id) {
				litRoom = room.id;
				daylight.position.copy(view.middle).add(new THREE.Vector3(0.9, 9.2, -1.1));
				daylight.target.position.copy(view.middle).add(new THREE.Vector3(2.4, 0, -0.35));
				daylight.intensity = 0;
				daylight.shadow.needsUpdate = true;
				if (view.candle) candle.position.copy(view.candle).y += 0.05;
				candle.intensity = 0;
			}
			toward(daylight, room.isOpenToSky ? (run.fight ? 200 : 330) : 0);
			toward(candle, view.candle ? (room.isShrineUsed ? 5 : 1.7) * flicker(time, 2) : 0);

			// Cold light from behind: it shows the next room, and the outline of a foe.
			const forward = forwardOf(heading);
			const isFight = Boolean(fight);
			const isOpen = chanceHere(run) === 'walk';
			cold.position.copy(view.middle).addScaledVector(forward, isFight ? 2.7 : PITCH * 0.86).setY(isFight ? 1.9 : 2.4);
			toward(cold, isFight ? 6.5 : isOpen ? 26 : 0);
		},
	};
}

function createAir(scene: THREE.Scene) {
	const beam = createBeam(new THREE.Vector3(1.3, 7.2, -0.9), new THREE.Vector3(2.3, 0, -0.35), 0.75, 1.1);
	const paleDust = createDust({ count: 130, middle: new THREE.Vector3(1.9, 2.6, -0.5), spread: new THREE.Vector3(1.1, 2.6, 1.1), color: '#bfe2e4', size: 0.011, opacity: 0.5 });
	const warmDust = createDust({ count: 130, middle: new THREE.Vector3(0, 1.7, 0), spread: new THREE.Vector3(3.4, 1.6, 3.4), color: '#ffb469', size: 0.009, opacity: 0.4 });
	const daylight = new THREE.Group();
	const anywhere = new THREE.Group();
	daylight.add(beam.object, paleDust.object);
	anywhere.add(warmDust.object);
	scene.add(daylight, anywhere);
	const all: Dust[] = [beam, paleDust, warmDust];
	return {
		follow(room: Room, middle: THREE.Vector3, time: number) {
			daylight.visible = room.isOpenToSky;
			daylight.position.copy(middle);
			anywhere.position.copy(middle);
			for (const { drift } of all) drift(time);
		},
	};
}
