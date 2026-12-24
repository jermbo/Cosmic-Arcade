/** The shop at night. You stand behind the counter. The customer stands in front of it, and rain runs down the window. */
import * as THREE from 'three';
import type { CustomerId } from '../core/customers.ts';
import type { ItemId } from '../core/items.ts';
import type { Mood } from '../core/trade.ts';
import { createKit, type Kit } from '../sculpt/kit.ts';
import { createRandom, type Random } from '../sculpt/random.ts';
import { block, limb, loft, skin, type Point } from '../sculpt/shapes.ts';
import { createDust } from './air.ts';
import { Bursts, BURSTS } from './bursts.ts';
import { createCustomerMaker, type CustomerFigure } from './customer-figures.ts';
import { bottle, books, coins, herbs, jar, putAt, scales, SHELF_GOODS, shield, sword } from './goods.ts';
import type { MakeItem } from './item-models.ts';
import { buildHalo, buildSmallFlame, createLantern, FLAME_COLOR, flicker } from './lantern.ts';
import type { Materials } from './materials.ts';
import type { Place } from './place.ts';

const COUNTER_TOP = 1;
const BACK_WALL = -3.7;
const CEILING = 2.75;
const HALF_WIDTH = 3.1;
const WINDOW = { x: -1.0, y: 1.72, width: 1.05, height: 1.15 };
const PLASTER = ['#5f5a4c', '#575245', '#656050'] as const;
const TIMBER = ['#4a3d32', '#554638', '#43382f', '#5c4c3c'] as const;
const LANTERN_HOOK: Point = [-0.37, 2.33, -0.76];
const CANDLES: Point[] = [[0.66, COUNTER_TOP + 0.145, -0.42], [0.735, COUNTER_TOP + 0.1, -0.36], [0.65, COUNTER_TOP + 0.075, -0.33]];

const ITEM_SPOT = new THREE.Vector3(0.03, COUNTER_TOP + 0.012, -0.36);
const BOUNCE_SECONDS = 0.7;

export interface Shop extends Place {
	/** Night is dark and wet. In the morning the shop is empty and pale. */
	setNight(isNight: boolean): void;
	/** Someone comes in. The one before leaves first. */
	welcome(customer?: CustomerId): void;
	showMood(mood: Mood | 'calm'): void;
	putOut(item?: ItemId): void;
	/** The item goes over the counter, and the coins come back. */
	handOver(): void;
	readonly isBusy: boolean;
}

export function createShop(materials: Materials, makeItem: MakeItem): Shop {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#0b0a0a');
	const random = createRandom(909);
	const kit = createKit(materials, 21);
	buildWalls(kit, random);
	buildWindow(kit);
	stockShelves(kit, random);
	buildCounter(kit, random);
	scene.add(kit.finish());

	const makeCustomer = createCustomerMaker(materials);
	const window = createWindowView();
	const dust = createDust({ count: 60, middle: new THREE.Vector3(0, 1.7, -1), spread: new THREE.Vector3(1.6, 0.8, 1), color: '#ffb469', size: 0.0045, opacity: 0.4 });
	const bursts = new Bursts();
	scene.add(window.object, dust.object, bursts.mesh);
	const lights = lightShop(scene, materials);

	const people: CustomerFigure[] = [];
	let next: CustomerId | undefined;
	let onCounter: { model: THREE.Group; age: number; soldAt?: number } | undefined;
	let morning = 0;
	let wantedMorning = 0;
	let isBusy = false;

	const clearCounter = () => {
		if (onCounter) scene.remove(onCounter.model);
		onCounter = undefined;
	};
	const updatePeople = (time: number, seconds: number) => {
		let isWalking = false;
		for (const person of [...people]) {
			isWalking = person.update(time, seconds) || isWalking;
			if (!person.isGone) continue;
			scene.remove(person.object);
			people.splice(people.indexOf(person), 1);
		}
		if (next && !people.length) {
			const person = makeCustomer(next);
			people.push(person);
			scene.add(person.object);
			next = undefined;
			isWalking = true;
		}
		return isWalking;
	};

	return {
		scene,
		exposure: 1.1,
		glow: 0.4,
		fieldOfView: (aspect) => (aspect < 0.75 ? 58 : THREE.MathUtils.clamp(54 - (aspect - 0.75) * 8, 42, 54)),
		get isBusy() { return isBusy; },
		setNight: (isNight) => { wantedMorning = isNight ? 0 : 1; },
		welcome(customer) {
			for (const person of people) person.leave();
			next = customer;
		},
		showMood: (mood) => people.at(-1)?.show(mood),
		putOut(item) {
			clearCounter();
			if (!item) return;
			const model = makeItem(item);
			model.position.copy(ITEM_SPOT);
			model.rotation.y = 0.3;
			scene.add(model);
			onCounter = { model, age: 0 };
		},
		handOver() {
			if (onCounter) onCounter.soldAt = onCounter.age;
			bursts.throw(new THREE.Vector3(0.3, COUNTER_TOP + 0.08, -0.3), BURSTS.coins);
		},
		update(camera, glance, time, seconds) {
			camera.position.set(glance.aside * -0.35, 1.58 + Math.sin(time * 0.9) * 0.004, 1.12);
			camera.rotation.set(glance.up * 0.5 - 0.075, glance.aside * 0.45, 0, 'YXZ');
			morning += (wantedMorning - morning) * (1 - Math.exp(-2.4 * seconds));
			window.update(time, morning);
			dust.drift(time);
			lights.burn(time, morning);
			bursts.update(seconds);
			const isWalking = updatePeople(time, seconds);
			if (onCounter && moveOnCounter(onCounter, seconds)) clearCounter();
			isBusy = isWalking || Boolean(next) || bursts.isBusy || Boolean(onCounter && (onCounter.age < BOUNCE_SECONDS || onCounter.soldAt !== undefined));
		},
	};
}

/** Lands with a bounce. When it is sold it hops, and goes to the customer. Returns true when it is gone. */
function moveOnCounter(shown: { model: THREE.Group; age: number; soldAt?: number }, seconds: number): boolean {
	shown.age += seconds;
	const { model, age, soldAt } = shown;
	const settle = Math.exp(-age * 6.5) * Math.cos(age * 19);
	model.scale.set(1 + settle * 0.16, 1 - settle * 0.26, 1 + settle * 0.16);
	model.position.y = ITEM_SPOT.y + Math.max(0, 0.22 - age * 1.9);
	if (soldAt === undefined) return false;
	const gone = (age - soldAt) / 0.85;
	const hop = Math.abs(Math.sin(Math.min(1, gone * 1.6) * Math.PI)) * 0.2;
	const away = Math.max(0, gone - 0.45) / 0.55;
	model.position.set(ITEM_SPOT.x, ITEM_SPOT.y + hop - away * 0.12, ITEM_SPOT.z - away ** 2 * 0.62);
	model.rotation.y = 0.3 + gone * 5;
	model.scale.multiplyScalar(1 + hop * 0.6 - away * 0.35);
	return gone >= 1;
}

function buildWalls(kit: Kit, random: Random) {
	const depth = 4.4;
	const middleZ = BACK_WALL + depth / 2;
	for (let x = -HALF_WIDTH; x < HALF_WIDTH; x += 0.26) {
		kit.add('wood', block(0.25, 0.06, depth, { cut: 0.01, rough: 0.004, random }), { at: [x + 0.13, -0.03, middleZ], color: random.pick(TIMBER) });
	}
	const { x: windowX, y: windowY, width, height } = WINDOW;
	const [left, right] = [windowX - width / 2, windowX + width / 2];
	const [sill, head] = [windowY - height / 2, windowY + height / 2];
	const panels: [number, number, number, number][] = [
		[-HALF_WIDTH, left, 0, CEILING], [right, HALF_WIDTH, 0, CEILING], [left, right, 0, sill], [left, right, head, CEILING],
	];
	for (const [fromX, toX, fromY, toY] of panels) plaster(kit, random, { fromX, toX, fromY, toY });

	const timber = (width: number, height: number, at: Point, turn: Point = [0, 0, 0]) =>
		kit.add('wood', block(width, height, 0.15, { cut: 0.02, rough: 0.008, random }), { at, turn, color: random.pick(TIMBER), vary: 0.14 });
	for (const x of [-2.95, -1.68, -0.32, 0.42, 2.0, 3.0]) timber(0.17, CEILING, [x, CEILING / 2, BACK_WALL + 0.03]);
	timber(HALF_WIDTH * 2, 0.17, [0, 0.98, BACK_WALL + 0.05]);
	timber(HALF_WIDTH * 2, 0.2, [0, CEILING - 0.1, BACK_WALL + 0.05]);
	timber(0.14, 1.5, [-2.3, 1.85, BACK_WALL + 0.02], [0, 0, 0.7]);

	for (const side of [-1, 1]) {
		kit.inside({ at: [side * HALF_WIDTH, 0, middleZ], turn: [0, (-side * Math.PI) / 2, 0] }, () => {
			kit.add('vault', block(depth, CEILING, 0.1, { cut: 0.01 }), { at: [0, CEILING / 2, -0.05], color: PLASTER[0] });
			for (const x of [-1.9, -0.6, 0.7]) timber(0.18, CEILING, [x, CEILING / 2, 0.03]);
		});
	}
	for (let x = -HALF_WIDTH; x < HALF_WIDTH; x += 0.32) kit.add('wood', block(0.31, 0.05, depth, { cut: 0.01, rough: 0.004, random }), { at: [x + 0.16, CEILING + 0.12, middleZ], color: '#33241a' });
	for (const z of [-3.1, -2.0, -0.78]) kit.add('wood', block(HALF_WIDTH * 2, 0.2, 0.19, { cut: 0.03, rough: 0.01, random }), { at: [0, CEILING, z], color: random.pick(TIMBER), vary: 0.14 });
	for (const [x, z] of [[-1.25, -2.0], [-0.62, -2.0], [0.7, -2.0], [1.18, -2.02], [1.62, -2.0], [0.32, -0.8], [1.02, -0.8], [-1.2, -0.8]]) putAt(kit, random, herbs, [x, CEILING - 0.09, z], random.around(3), 1.05);
}

function plaster(kit: Kit, random: Random, { fromX, toX, fromY, toY }: { fromX: number; toX: number; fromY: number; toY: number }) {
	const columns = Math.max(1, Math.round((toX - fromX) / 0.5));
	const rows = Math.max(1, Math.round((toY - fromY) / 0.5));
	const [width, height] = [(toX - fromX) / columns, (toY - fromY) / rows];
	for (let column = 0; column < columns; column++) {
		for (let row = 0; row < rows; row++) {
			kit.add('stone', block(width + 0.03, height + 0.03, 0.1, { cut: 0.006, rough: 0.012, random }), {
				at: [fromX + width * (column + 0.5), fromY + height * (row + 0.5), BACK_WALL - 0.05], color: random.pick(PLASTER), vary: 0.05,
			});
		}
	}
}

function buildWindow(kit: Kit) {
	const { x, y, width, height } = WINDOW;
	const z = BACK_WALL + 0.06;
	const lead = { color: '#23211e', vary: 0.1 };
	const wood = { color: '#5a412e', vary: 0.12 };
	for (const side of [-1, 1]) {
		kit.add('wood', block(0.11, height + 0.2, 0.17, { cut: 0.02 }), { at: [x + (side * width) / 2, y, z], ...wood });
		kit.add('wood', block(width + 0.3, 0.11, side < 0 ? 0.3 : 0.18, { cut: 0.02 }), { at: [x, y + (side * height) / 2, z + (side < 0 ? 0.05 : 0)], ...wood });
	}
	kit.add('wood', block(0.055, height, 0.08, { cut: 0.012 }), { at: [x, y, z - 0.02], ...wood });
	// Lead lines in a diamond pattern.
	const step = 0.21;
	for (let start = -height; start < width; start += step) {
		for (const lean of [-1, 1]) {
			const ends = [0, height].map((rise): Point => {
				const across = lean > 0 ? start + rise : width - start - rise;
				return [x - width / 2 + across, y - height / 2 + rise, BACK_WALL + 0.02];
			});
			const [from, to] = clipToWindow(ends[0], ends[1]);
			if (from && to) kit.add('iron', limb([from, to], [0.0065], { sides: 4, steps: 1 }), lead);
		}
	}
	const random = createRandom(6);
	putAt(kit, random, jar, [x - 0.32, y - height / 2 + 0.055, z + 0.1], 0, 0.8);
	putAt(kit, random, bottle, [x + 0.3, y - height / 2 + 0.055, z + 0.1]);
}

/** Cuts a slanted line where it leaves the window. */
function clipToWindow(from: Point, to: Point): [Point, Point] | [] {
	const [left, right] = [WINDOW.x - WINDOW.width / 2, WINDOW.x + WINDOW.width / 2];
	const slope = (to[0] - from[0]) / (to[1] - from[1]);
	const cut = ([px, py, pz]: Point): Point => {
		const inside = Math.min(right, Math.max(left, px));
		return [inside, py + (inside - px) / slope, pz];
	};
	const [start, end] = [cut(from), cut(to)];
	return end[1] - start[1] > 0.02 ? [start, end] : [];
}

function stockShelves(kit: Kit, random: Random) {
	const levels = [0.62, 1.12, 1.6, 2.06];
	for (const y of levels) {
		kit.add('wood', block(1.5, 0.045, 0.32, { cut: 0.01, rough: 0.005, random }), { at: [1.22, y, BACK_WALL + 0.24], color: random.pick(TIMBER) });
		for (let place = 0; place < 5; place++) putAt(kit, random, random.pick(SHELF_GOODS), [0.63 + place * 0.29 + random.around(0.02), y + 0.022, BACK_WALL + 0.25], random.around(0.35));
	}
	putAt(kit, random, shield, [-2.3, 1.75, BACK_WALL + 0.13], 0, 1.1);
	putAt(kit, random, sword, [-1.95, 2.45, BACK_WALL + 0.16], 0, 1.15);
	for (const y of [0.9, 1.45, 2.0]) {
		kit.add('wood', block(0.3, 0.045, 2.0, { cut: 0.01, rough: 0.005, random }), { at: [HALF_WIDTH - 0.2, y, -2.3], color: random.pick(TIMBER) });
		for (let place = 0; place < 6; place++) putAt(kit, random, random.pick(SHELF_GOODS), [HALF_WIDTH - 0.22, y + 0.022, -3.05 + place * 0.3], -Math.PI / 2 + random.around(0.4));
	}
	putAt(kit, random, sword, [-HALF_WIDTH + 0.08, 2.3, -2.2], Math.PI / 2, 1.2);
	putAt(kit, random, sword, [-HALF_WIDTH + 0.08, 2.3, -1.9], Math.PI / 2, 1.1);
}

/** The cloth where you put what is for sale. It has a few creases. */
function layCloth(kit: Kit, random: Random) {
	const steps = 6;
	const rows = Array.from({ length: steps + 1 }, (_, row) =>
		Array.from({ length: steps + 1 }, (_, column) => new THREE.Vector3(
			(column / steps - 0.5) * 0.46 + random.around(0.006), COUNTER_TOP + 0.006 + Math.max(0, Math.sin(column * 2.1 + row * 0.7)) * 0.007, (0.5 - row / steps) * 0.34 + random.around(0.006))));
	kit.add('cloth', skin(rows), { at: [0.03, 0, -0.36], turn: [0, 0.12, 0], color: '#5a3a3c', vary: 0.1 });
}

function buildCounter(kit: Kit, random: Random) {
	const planks = [-0.64, -0.41, -0.18, 0.05, 0.28];
	const grain = (color: THREE.Color, middle: THREE.Vector3) => color.multiplyScalar(0.9 + 0.14 * Math.sin(middle.x * 9 + middle.z * 31));
	for (const z of planks) kit.add('wood', block(5.6, 0.075, 0.222, { cut: 0.012, rough: 0.003, random }), { at: [0, COUNTER_TOP - 0.0375, z], color: random.pick(['#665342', '#6e5a47', '#5f4d3d']), vary: 0.08, paint: grain });
	kit.add('wood', block(5.6, 0.1, 0.06, { cut: 0.015 }), { at: [0, COUNTER_TOP - 0.06, -0.78], color: '#54392a' });
	kit.add('wood', block(5.5, 0.9, 0.08, { cut: 0.01 }), { at: [0, 0.45, -0.66], color: '#43372d' });

	putAt(kit, random, scales, [-0.62, COUNTER_TOP, -0.42], 0.28, 1.05);
	layCloth(kit, random);
	putAt(kit, random, coins, [0.36, COUNTER_TOP, -0.26], 0.5);
	putAt(kit, random, books, [1.12, COUNTER_TOP, -0.45], -0.35, 0.95);
	putAt(kit, random, bottle, [-1.05, COUNTER_TOP, -0.5]);
	putAt(kit, random, jar, [-1.25, COUNTER_TOP, -0.38]);

	kit.add('brass', loft([{ y: 0, rx: 0.1 }, { y: 0.008, rx: 0.11 }, { y: 0.018, rx: 0.12 }, { y: 0.012, rx: 0.1 }], { sides: 12 }), { at: [0.685, COUNTER_TOP, -0.37], color: '#93703a' });
	for (const [x, y, z] of CANDLES) {
		const tall = y - COUNTER_TOP - 0.02;
		kit.add('skin', loft([{ y: 0, rx: 0.036 }, { y: 0.012, rx: 0.028 }, { y: tall, rx: 0.024 }, { y: tall - 0.004, rx: 0.012 }], { sides: 8 }), { at: [x, COUNTER_TOP + 0.012, z], color: '#cdb98c', vary: 0.06 });
	}
}

/** What you see through the glass: rain over a blue night, or a pale dry morning. */
function createWindowView() {
	const uniforms = { uTime: { value: 0 }, uMorning: { value: 0 } };
	const material = new THREE.ShaderMaterial({
		uniforms,
		vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: /* glsl */ `
			uniform float uTime, uMorning; varying vec2 vUv;
			float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
			float runs(vec2 p, float columns, float speed) {
				float column = floor(p.x * columns);
				float luck = hash(vec2(column, 3.0));
				float place = fract(p.y * (1.1 + luck) + uTime * speed * (0.5 + luck) + luck * 9.0);
				float across = abs(fract(p.x * columns + sin(p.y * 22.0 + luck * 40.0) * 0.12) - 0.5);
				return smoothstep(0.0, 0.03, place) * (1.0 - smoothstep(0.05, 0.42, place)) * (1.0 - smoothstep(0.04, 0.26, across)) * step(0.35, luck);
			}
			void main() {
				float height = smoothstep(0.1, 1.0, vUv.y + sin(vUv.x * 5.0) * 0.06);
				vec3 night = mix(vec3(0.028, 0.05, 0.072), vec3(0.09, 0.165, 0.215), height);
				vec3 dawn = mix(vec3(0.95, 0.66, 0.42), vec3(0.42, 0.52, 0.58), height);
				float hill = 0.3 + 0.06 * sin(vUv.x * 7.0 + 1.0) + 0.03 * sin(vUv.x * 19.0);
				vec3 sky = mix(night, dawn, uMorning) * (vUv.y < hill ? 0.42 : 1.0);
				float wet = (runs(vUv, 17.0, 0.32) + runs(vUv + 0.37, 29.0, 0.2) * 0.6) * (1.0 - uMorning);
				gl_FragColor = vec4(sky + vec3(0.22, 0.36, 0.42) * wet * 0.55, 1.0);
			}`,
	});
	const object = new THREE.Mesh(new THREE.PlaneGeometry(WINDOW.width, WINDOW.height), material);
	object.position.set(WINDOW.x, WINDOW.y, BACK_WALL + 0.004);
	return {
		object,
		update(time: number, morning: number) {
			uniforms.uTime.value = time;
			uniforms.uMorning.value = morning;
		},
	};
}

function lightShop(scene: THREE.Scene, materials: Materials) {
	const sky = new THREE.HemisphereLight('#7f93a3', '#2a2019', 0.42);

	const lantern = createLantern(materials);
	lantern.object.position.set(...LANTERN_HOOK);
	lantern.object.scale.setScalar(1.15);
	const chain = createKit(materials, 3);
	chain.add('iron', limb([LANTERN_HOOK, [LANTERN_HOOK[0], CEILING - 0.08, LANTERN_HOOK[2] - 0.02]], [0.006], { sides: 4, steps: 1 }), { color: '#4b463e' });
	const lanternLight = new THREE.PointLight(FLAME_COLOR, 9, 12, 1.5);
	lanternLight.position.set(LANTERN_HOOK[0] + 0.06, LANTERN_HOOK[1] - 0.3, LANTERN_HOOK[2] + 0.22);
	lanternLight.castShadow = true;
	lanternLight.shadow.mapSize.set(1024, 1024);
	lanternLight.shadow.camera.near = 0.12;
	lanternLight.shadow.normalBias = 0.012;
	lanternLight.shadow.radius = 3;

	const candleLight = new THREE.PointLight('#ff9d4d', 0.7, 4, 1.4);
	candleLight.position.set(0.62, COUNTER_TOP + 0.26, -0.3);
	const flames = CANDLES.map((at) => {
		const flame = buildSmallFlame();
		flame.scale.setScalar(0.7);
		flame.position.set(...at);
		const halo = buildHalo(0.26);
		halo.material.opacity = 0.45;
		flame.add(halo);
		return flame;
	});

	// A fire that you do not see, to the right. It keeps the far side of the room warm.
	const hearth = new THREE.PointLight('#ff9450', 5, 7, 1.6);
	hearth.position.set(2.2, 0.8, -1.5);
	const moon = new THREE.PointLight('#7fb8d6', 11, 5, 1.6);
	moon.position.set(WINDOW.x + 0.05, WINDOW.y + 0.35, BACK_WALL + 0.75);
	scene.add(sky, lantern.object, chain.finish(), lanternLight, candleLight, hearth, moon, ...flames);

	return {
		burn(time: number, morning: number) {
			lantern.object.rotation.z = Math.sin(time * 0.8) * 0.02;
			lantern.burn(1 - morning * 0.88, time);
			lanternLight.intensity = (10 - morning * 9) * flicker(time);
			candleLight.intensity = 0.7 * (1 - morning * 0.8) * flicker(time, 1);
			hearth.intensity = (5 - morning * 3) * flicker(time * 1.4, 3) ** 2;
			sky.intensity = 0.42 + morning * 1.3;
			moon.intensity = 11 + morning * 7;
			moon.color.set('#7fb8d6').lerp(MORNING_SUN, morning);
			flames.forEach((flame, index) => {
				flame.visible = morning < 0.5;
				flame.scale.set(0.7, 0.7 * flicker(time * 1.3, index + 4) ** 3, 0.7);
			});
		},
	};
}

const MORNING_SUN = new THREE.Color('#ffd2a6');
