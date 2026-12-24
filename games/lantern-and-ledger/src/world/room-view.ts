/** One room of the ruin on the screen: its walls, chest, shrine and foe. */
import * as THREE from 'three';
import { HEADINGS, type Heading } from '../core/compass.ts';
import type { Dungeon, Room } from '../core/dungeon.ts';
import { neighbour } from '../core/dungeon.ts';
import type { FoeFigure, MakeFoe } from './foes.ts';
import { buildHalo, buildSmallFlame } from './lantern.ts';
import { CHEST_HINGE, HALF, PITCH, SHRINE_CANDLES, type PieceName, type Pieces } from './pieces.ts';

const LID_OPEN = -1.9;

export interface RoomView {
	object: THREE.Group;
	middle: THREE.Vector3;
	foe?: FoeFigure;
	/** Where the shrine's light stands, if there is a shrine. */
	candle?: THREE.Vector3;
	/** Hangs a new wall when a secret one opens. */
	changeWall(heading: Heading): void;
	openChest(): void;
	lightCandles(): void;
	update(yaw: number, time: number, seconds: number): boolean;
}

export const middleOf = ({ x, y }: Room) => new THREE.Vector3(x * PITCH, 0, y * PITCH);
export const yawOf = (heading: Heading) => (heading * Math.PI) / 2;
export const forwardOf = (yaw: number) => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));

export function createRoomView(dungeon: Dungeon, room: Room, pieces: Pieces, makeFoe: MakeFoe): RoomView {
	const object = new THREE.Group();
	const middle = middleOf(room);
	object.position.copy(middle);
	object.add(pieces(room.shell === 'crypt' ? 'crypt' : room.isOpenToSky ? 'hallOpen' : 'hall'));

	const walls = HEADINGS.map((heading) => {
		const wall = new THREE.Group();
		wall.rotation.y = yawOf(heading);
		object.add(wall);
		return wall;
	});
	const hang = (heading: Heading) => {
		const wall = walls[heading];
		wall.clear();
		const face = pieces(pieceFor(room, heading));
		face.position.z = -HALF;
		wall.add(face);
		// Each passage is built once, by the room to its south or east.
		if (room.walls[heading] === 'arch' && neighbour(dungeon, room, heading) && heading < 2) {
			const passage = pieces('passage');
			passage.position.z = -PITCH / 2;
			wall.add(passage);
		}
	};
	for (const heading of HEADINGS) hang(heading);

	const lid = room.chest && placeChest(walls[room.chest.side], pieces);
	const shrineSide = room.walls.indexOf('shrine');
	const flames = shrineSide >= 0 ? placeFlames(walls[shrineSide], room.isShrineUsed) : [];

	const foe = room.foe && makeFoe(room.foe.kind);
	if (foe) object.add(foe.object);
	object.updateMatrixWorld(true);

	return {
		object, middle, foe,
		candle: flames[0]?.getWorldPosition(new THREE.Vector3()),
		changeWall: hang,
		openChest: () => { if (lid) lid.userData.isOpen = true; },
		lightCandles: () => { for (const flame of flames) flame.visible = true; },
		update(yaw, time, seconds) {
			foe?.update(yaw, time, seconds);
			if (!lid?.userData.isOpen || lid.rotation.x <= LID_OPEN) return false;
			lid.rotation.x = Math.max(LID_OPEN, lid.rotation.x - seconds * 3.4);
			return true;
		},
	};
}

function pieceFor({ shell, walls, id }: Room, heading: Heading): PieceName {
	const wall = walls[heading];
	switch (wall) {
		case 'home': case 'shrine': case 'roots': return wall;
		case 'arch': return `${shell}Arch`;
		case 'secret': return `${shell}Secret`;
		case 'solid': return (id + heading) % 2 ? `${shell}Solid` : `${shell}Solid2`;
	}
}

function placeChest(wall: THREE.Group, pieces: Pieces): THREE.Group {
	const chest = new THREE.Group();
	const lid = pieces('chestLid');
	lid.position.set(...CHEST_HINGE);
	chest.add(pieces('chest'), lid);
	chest.position.set(0, 0, -HALF + 0.95);
	chest.scale.setScalar(1.25);
	wall.add(chest);
	return lid;
}

function placeFlames(wall: THREE.Group, areAllLit: boolean): THREE.Object3D[] {
	return SHRINE_CANDLES.map(([x, height, z], index) => {
		const flame = buildSmallFlame();
		flame.position.set(x, height + 0.02, z - HALF);
		const halo = buildHalo(0.42);
		halo.material.opacity = 0.5;
		flame.add(halo);
		flame.visible = index === 0 || areAllLit;
		wall.add(flame);
		return flame;
	});
}
