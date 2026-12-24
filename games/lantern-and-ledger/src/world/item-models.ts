/** The figure of each thing for sale, carved once, and a small picture of it for the lists. */
import * as THREE from 'three';
import { ITEM_IDS, type ItemId } from '../core/items.ts';
import { createKit } from '../sculpt/kit.ts';
import { createRandom } from '../sculpt/random.ts';
import { bottle, books, casket, goblet, graveLight, helm, jar, lamp, scrolls, shield, sword, type Good } from './goods.ts';
import type { Materials } from './materials.ts';

interface Shape {
	good: Good;
	size: number;
	/** Lifts things that hang from their origin. */
	lift?: number;
	turn?: number;
	tilt?: number;
}

const SHAPES: Record<ItemId, Shape> = {
	tincture: { good: bottle, size: 1.25 },
	honey: { good: jar, size: 1 },
	goblet: { good: goblet, size: 1.35 },
	lamp: { good: lamp, size: 1.25 },
	scrolls: { good: scrolls, size: 1.1, turn: 0.4 },
	graveLight: { good: graveLight, size: 0.95 },
	histories: { good: books, size: 0.95 },
	helm: { good: helm, size: 1.05 },
	sword: { good: sword, size: 0.62, lift: 0.36, tilt: 0.95 },
	casket: { good: casket, size: 1.05 },
	shield: { good: shield, size: 0.42, lift: 0.17 },
};

export type MakeItem = (id: ItemId) => THREE.Group;

/** Each model stands on y = 0 and is about as tall as a hand. */
export function createItemMaker(materials: Materials): MakeItem {
	const carved = new Map<ItemId, THREE.Group>();
	return (id) => {
		let model = carved.get(id);
		if (!model) {
			const { good, size, lift = 0, turn = 0, tilt = 0 } = SHAPES[id];
			const kit = createKit(materials, 31);
			kit.inside({ at: [0, lift, 0], turn: [0, turn, tilt], size }, () => good(kit, createRandom(ITEM_IDS.indexOf(id) + 2)));
			model = kit.finish();
			carved.set(id, model);
		}
		return model.clone();
	};
}

const PICTURE_SIZE = 144;

/** Takes a photo of every item. Runs once, before the game uses the canvas. */
export function drawItemPictures(renderer: THREE.WebGLRenderer, makeItem: MakeItem): Record<ItemId, string> {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#3b2e21');
	const warm = new THREE.DirectionalLight('#ffe2c0', 5.6);
	warm.position.set(1.4, 2, 2);
	const cold = new THREE.DirectionalLight('#9ccbd8', 3);
	cold.position.set(-2, 1.2, -1.4);
	scene.add(warm, cold, new THREE.HemisphereLight('#c9b79c', '#4a3a2c', 2));
	const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10);
	renderer.setPixelRatio(1);
	renderer.setSize(PICTURE_SIZE, PICTURE_SIZE, false);

	const pictures = {} as Record<ItemId, string>;
	for (const id of ITEM_IDS) {
		const model = makeItem(id);
		model.rotation.y = -0.45;
		const box = new THREE.Box3().setFromObject(model);
		const middle = box.getCenter(new THREE.Vector3());
		const reach = box.getSize(new THREE.Vector3()).length() * 0.5;
		camera.position.set(middle.x, middle.y + reach * 0.9, middle.z + reach * 4.6);
		camera.lookAt(middle);
		scene.add(model);
		renderer.render(scene, camera);
		pictures[id] = renderer.domElement.toDataURL('image/jpeg', 0.9);
		scene.remove(model);
	}
	return pictures;
}
