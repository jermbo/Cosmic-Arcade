import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.ts';
import type { SurpriseDef, SurpriseKind, TopperId } from '../levels/types.ts';
import type { PropId, Surprise } from '../sim/surprise.ts';
import { box, paintGeometry } from './shapes.ts';

/** The look of the big surprises: the parts that move, the scenery around them, and the toppers for the roof of the car. */

const DEG = Math.PI / 180;
const HAZARD = 0xffd23f;
const INK = 0x23252e;
const RED = 0xe5383b;
const CREAM = 0xfff6e5;
const STEEL = 0xaab4c0;

type Parts = THREE.BufferGeometry[];

function tube(top: number, bottom: number, height: number, x: number, y: number, z: number, hex: number, sides = 10): THREE.BufferGeometry {
	return paintGeometry(new THREE.CylinderGeometry(top, bottom, height, sides).translate(x, y, z), hex);
}

function ball(radius: number, x: number, y: number, z: number, hex: number): THREE.BufferGeometry {
	return paintGeometry(new THREE.IcosahedronGeometry(radius, 1).translate(x, y, z), hex);
}

/** One mesh from many parts, with its own material, so a wreck can turn dark. */
export function meshOf(parts: Parts): THREE.Mesh {
	const geometry = mergeGeometries(parts);
	for (const part of parts) part.dispose();
	const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}

/** A flat sign with words on it. */
function sign(text: string, width: number, height: number, ground: string, ink: string): THREE.Mesh {
	const canvas = document.createElement('canvas');
	canvas.width = 512;
	canvas.height = Math.round((512 * height) / width);
	const pen = canvas.getContext('2d');
	if (pen) {
		pen.fillStyle = ground;
		pen.fillRect(0, 0, canvas.width, canvas.height);
		pen.fillStyle = ink;
		pen.textAlign = 'center';
		pen.textBaseline = 'middle';
		const lines = text.split('\n');
		let size = (canvas.height / lines.length) * 0.82;
		const font = (px: number): string => `${px}px Impact, "Arial Narrow Bold", sans-serif`;
		pen.font = font(size);
		const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
		size *= Math.min(1, (canvas.width * 0.9) / widest);
		pen.font = font(size);
		lines.forEach((line, i) => pen.fillText(line, canvas.width / 2, (canvas.height * (i + 0.54)) / lines.length));
	}
	const map = new THREE.CanvasTexture(canvas);
	map.colorSpace = THREE.SRGBColorSpace;
	return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
}

/** The thing that the player must hit. All of them stand on the same striped base. */
function triggerParts(kind: SurpriseKind): Parts {
	const parts: Parts = [];
	for (let i = 0; i < 5; i++) parts.push(box(0.36, 0.34, 1.8, (i - 2) * 0.36, -0.93, 0, i % 2 === 0 ? HAZARD : INK));
	switch (kind) {
		case 'train': {
			parts.push(box(0.22, 2.6, 0.22, 0, 0.5, 0, CREAM), box(0.9, 0.9, 0.7, 0, -0.35, 0, RED), box(1.3, 0.34, 0.3, 0, 0.85, 0, INK));
			for (const x of [-0.45, 0.45]) parts.push(paintGeometry(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 10).rotateX(Math.PI / 2).translate(x, 0.85, 0), 0xff3b47));
			for (const a of [-0.7, 0.7]) parts.push(paintGeometry(new THREE.BoxGeometry(1.9, 0.28, 0.1).rotateZ(a).translate(0, 1.75, 0), CREAM));
			break;
		}
		case 'crane':
			parts.push(box(1.5, 0.9, 1.1, 0, -0.3, 0, 0xf2a541), paintGeometry(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 12).rotateZ(Math.PI / 2).translate(0, 0.45, 0), INK), box(0.16, 1.3, 1.1, 0.7, 0.3, 0, HAZARD), box(0.16, 1.3, 1.1, -0.7, 0.3, 0, HAZARD), box(0.14, 1.1, 0.14, 0.95, 0.7, 0, RED), ball(0.2, 0.95, 1.3, 0, RED));
			break;
		case 'station':
			parts.push(box(1.1, 2, 0.8, 0, 0.2, 0, RED), box(0.8, 0.5, 0.86, 0, 0.7, 0, CREAM), box(1.2, 0.3, 0.9, 0, 1.3, 0, CREAM), box(0.12, 1.2, 0.12, 0.66, 0.2, 0, INK), ball(0.42, 0, 1.8, 0, HAZARD));
			break;
		case 'fireworks': {
			parts.push(box(2.8, 1, 1.6, 0, -0.3, 0, 0x7a6fa8));
			for (const x of [-1.3, 1.3]) parts.push(box(0.14, 2.4, 0.14, x, 0.6, 0.6, CREAM), box(0.14, 2.4, 0.14, x, 0.6, -0.6, CREAM));
			for (let i = 0; i < 7; i++) parts.push(box(0.45, 0.16, 2.1, (i - 3) * 0.45, 1.85 + (i % 2) * 0.02, 0, i % 2 === 0 ? RED : CREAM));
			for (let i = 0; i < 5; i++) {
				const hex = [RED, HAZARD, 0x3fa7a0, 0x8ecae6, 0xff5a9d][i];
				parts.push(tube(0.14, 0.14, 0.8, (i - 2) * 0.5, 0.6, 0.1, hex), tube(0, 0.2, 0.35, (i - 2) * 0.5, 1.15, 0.1, CREAM));
			}
			break;
		}
		case 'globe':
			parts.push(box(1, 1.1, 0.9, 0, -0.3, 0, STEEL), box(0.2, 1.8, 0.2, 0, 0.9, 0.2, INK), ball(0.36, 0, 1.85, 0.2, RED));
			break;
		case 'blimp':
			parts.push(box(1.2, 0.6, 1.2, 0, -0.5, 0, STEEL), paintGeometry(new THREE.CylinderGeometry(0.95, 0.6, 1.4, 12).rotateX(0.5).translate(0, 0.5, 0), INK), paintGeometry(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 12).translate(0, 0.72, 0).rotateX(0.5).translate(0, 0.5, 0), 0xfff7c2));
			break;
	}
	return parts;
}

function trainParts(loco: boolean): Parts {
	const [w, h, l] = CONFIG.surprise.train.size;
	const floor = -h / 2;
	const parts: Parts = [box(w * 0.8, 0.5, l, 0, floor + 0.45, 0, INK)];
	for (const z of [-0.36, -0.22, 0.22, 0.36]) for (const x of [-1, 1]) parts.push(paintGeometry(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 10).rotateZ(Math.PI / 2).translate(x * w * 0.4, floor + 0.3, z * l), 0x14151a));
	if (loco) {
		parts.push(box(w, h * 0.62, l * 0.72, 0, floor + 0.7 + h * 0.31, -l * 0.12, RED), box(w * 0.98, h * 0.4, l * 0.26, 0, floor + 0.7 + h * 0.2, l * 0.36, RED), box(w * 1.02, 0.4, l * 0.98, 0, floor + 1.15, 0, HAZARD), box(w * 0.9, h * 0.24, 0.1, 0, floor + 0.7 + h * 0.5, l * 0.242, 0x26324a), box(w + 0.04, h * 0.2, l * 0.14, 0, floor + 0.7 + h * 0.48, l * 0.13, 0x26324a), box(w * 0.5, 0.3, l * 0.4, 0, h / 2 + 0.05, -l * 0.15, INK));
		for (const x of [-0.8, 0.8]) parts.push(ball(0.3, x, floor + 1.7, l / 2, 0xfff3b0));
		for (let i = 0; i < 6; i++) parts.push(box(w / 6, 0.6, 0.3, (i - 2.5) * (w / 6), floor + 0.5, l / 2, i % 2 === 0 ? HAZARD : INK));
	} else {
		parts.push(box(w, h * 0.66, l * 0.94, 0, floor + 0.7 + h * 0.33, 0, 0x2a7f77));
		for (let i = 0; i < 7; i++) parts.push(box(w + 0.1, h * 0.66, 0.2, 0, floor + 0.7 + h * 0.33, (i - 3) * l * 0.145, 0x1f625c));
		parts.push(box(w * 0.94, 0.2, l * 0.9, 0, floor + 0.75 + h * 0.66, 0, 0x8a5a3a));
	}
	return parts;
}

/** A globe with green lands, white poles, and a brass band. */
function globeParts(): Parts {
	const r = CONFIG.surprise.globe.radius;
	const geometry = new THREE.IcosahedronGeometry(r, 5);
	const position = geometry.getAttribute('position');
	const colours = new Float32Array(position.count * 3);
	const lands = [[0.6, 0.5, 0.6, 0.62], [0.75, -0.2, 0.62, 0.55], [-0.7, 0.45, 0.5, 0.6], [-0.5, -0.45, 0.72, 0.5], [0.1, 0.35, -0.95, 0.8], [0.8, -0.5, -0.4, 0.42], [-0.85, 0.1, -0.5, 0.45]].map(([x, y, z, size]) => ({ at: new THREE.Vector3(x, y, z).normalize(), size }));
	const centre = new THREE.Vector3();
	const colour = new THREE.Color();
	// One colour for each triangle, so the coasts are clean.
	for (let i = 0; i < position.count; i += 3) {
		centre.set(0, 0, 0);
		for (let k = 0; k < 3; k++) centre.add(new THREE.Vector3().fromBufferAttribute(position, i + k));
		centre.normalize();
		const wobble = Math.sin(centre.x * 9) * 0.09 + Math.cos(centre.z * 11 + centre.y * 7) * 0.09;
		const land = lands.some((l) => centre.angleTo(l.at) + wobble < l.size);
		colour.setHex(Math.abs(centre.y) > 0.9 ? 0xf7fbff : land ? 0x5fbf5a : 0x2f7fd0);
		for (let k = 0; k < 3; k++) colours.set([colour.r, colour.g, colour.b], (i + k) * 3);
	}
	geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
	geometry.deleteAttribute('uv');
	return [geometry, paintGeometry(new THREE.TorusGeometry(r * 1.02, 0.12, 6, 40).rotateX(Math.PI / 2), 0xf2c14e)];
}

function blimpModel(): THREE.Object3D {
	const [w, , l] = CONFIG.surprise.blimp.size;
	const hull = new THREE.SphereGeometry(1, 16, 14).rotateX(Math.PI / 2).scale(w / 2, w / 2, l / 2);
	const parts: Parts = [paintGeometry(hull, CREAM), paintGeometry(new THREE.CylinderGeometry(w * 0.445, w * 0.445, 1, 16).rotateX(Math.PI / 2).translate(0, 0, l * 0.22), RED), box(1.5, 1.1, 4, 0, -w / 2 - 0.3, 1, INK), box(1.54, 0.4, 3.4, 0, -w / 2 - 0.15, 1.2, 0xfff3b0)];
	for (let i = 0; i < 4; i++) parts.push(paintGeometry(new THREE.BoxGeometry(0.24, 3, 3).translate(0, w * 0.36, -l * 0.4).rotateZ((i * Math.PI) / 2), RED));
	const group = new THREE.Group();
	group.add(meshOf(parts));
	for (const side of [-1, 1]) {
		const board = sign('NEWS 9', 7.6, 2.2, '#e5383b', '#fff6e5');
		board.position.set(side * (w / 2 + 0.06), 0, -0.6);
		board.rotation.y = (side * Math.PI) / 2;
		group.add(board);
	}
	return group;
}

export function makeProp(prop: PropId, kind: SurpriseKind): THREE.Object3D {
	switch (prop) {
		case 'trigger':
			return meshOf(triggerParts(kind));
		case 'loco':
			return meshOf(trainParts(true));
		case 'wagon':
			return meshOf(trainParts(false));
		case 'load': {
			const [w, h, l] = CONFIG.surprise.crane.size;
			const parts: Parts = [box(w, h, l, 0, 0, 0, 0xe76f51)];
			for (let i = 0; i < 9; i++) parts.push(box(w + 0.12, h * 0.9, 0.3, 0, 0, (i - 4) * l * 0.11, 0xc9573a));
			for (const y of [-1, 1]) for (const x of [-1, 1]) parts.push(box(0.24, 0.24, l + 0.1, (x * w) / 2, (y * h) / 2, 0, INK));
			return meshOf(parts);
		}
		case 'canopy': {
			const [w, h, l] = CONFIG.surprise.station.canopy;
			return meshOf([box(w, h, l, 0, 0, 0, CREAM), box(w + 0.2, h * 0.6, l + 0.2, 0, 0, 0, RED), box(w * 0.5, 0.1, l * 0.7, 0, -h / 2, 0, 0xfff3b0)]);
		}
		case 'rocket':
			return meshOf([paintGeometry(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 8).rotateX(Math.PI / 2), RED), paintGeometry(new THREE.ConeGeometry(0.36, 0.7, 8).rotateX(Math.PI / 2).translate(0, 0, 1), HAZARD), box(0.08, 0.08, 2, 0, 0, -1.4, CREAM)]);
		case 'globe':
			return meshOf(globeParts());
		case 'blimp':
			return blimpModel();
	}
}

/** A topper, with its bottom at the height 0. */
export function makeTopper(id: TopperId): THREE.Mesh {
	switch (id) {
		case 'cone':
			return meshOf([tube(0.3, 0.06, 0.6, 0, 0.36, 0, 0xd9a35f), ball(0.36, 0, 0.82, 0, 0xffb3c7), ball(0.28, 0, 1.2, 0, CREAM), ball(0.1, 0, 1.5, 0, RED), box(0.5, 0.08, 0.5, 0, 0.04, 0, INK)]);
		case 'lights':
			return meshOf([box(0.4, 1.2, 0.36, 0, 0.75, 0, INK), box(0.16, 0.2, 0.16, 0, 0.08, 0, STEEL), ...[[1.12, 0xff3b47], [0.76, 0xffc93c], [0.4, 0x4dff88]].flatMap(([y, hex]) => [ball(0.15, 0, y, 0.18, hex), ball(0.15, 0, y, -0.18, hex)])]);
		case 'duck':
			return meshOf([paintGeometry(new THREE.SphereGeometry(0.5, 10, 8).scale(1, 0.7, 1.3).translate(0, 0.35, 0), HAZARD), ball(0.34, 0, 0.9, 0.34, HAZARD), box(0.3, 0.1, 0.3, 0, 0.84, 0.72, 0xff7a1f), ball(0.07, 0.2, 1, 0.6, INK), ball(0.07, -0.2, 1, 0.6, INK), paintGeometry(new THREE.ConeGeometry(0.2, 0.4, 6).rotateX(-0.9).translate(0, 0.6, -0.62), HAZARD)]);
		case 'party':
			return meshOf([paintGeometry(new THREE.ConeGeometry(0.46, 1.2, 12).translate(0, 0.6, 0), 0xff5a9d), tube(0.24, 0.32, 0.18, 0, 0.5, 0, HAZARD), tube(0.1, 0.18, 0.18, 0, 0.9, 0, 0x8ecae6), ball(0.18, 0, 1.24, 0, CREAM)]);
		case 'globe': {
			const globe = meshOf(globeParts());
			globe.geometry.scale(0.16, 0.16, 0.16);
			globe.geometry.translate(0, 0.62, 0);
			return globe;
		}
		case 'crown': {
			const parts: Parts = [tube(0.5, 0.44, 0.4, 0, 0.2, 0, 0xf2c14e, 12)];
			for (let i = 0; i < 6; i++) {
				const a = (i / 6) * Math.PI * 2;
				parts.push(paintGeometry(new THREE.ConeGeometry(0.16, 0.5, 4).translate(Math.sin(a) * 0.4, 0.62, Math.cos(a) * 0.4), 0xf2c14e), ball(0.09, Math.sin(a) * 0.4, 0.9, Math.cos(a) * 0.4, i % 2 === 0 ? RED : 0x2f7fd0));
			}
			return meshOf(parts);
		}
	}
}

/** The ice cream van: cream and pink, with a giant cone on the roof. */
export function iceCreamVan(w: number, h: number, l: number): Parts {
	return [
		box(w, h * 0.42, l, 0, -h * 0.17, 0, 0xffb3c7),
		box(w, h * 0.46, l * 0.74, 0, h * 0.26, -l * 0.13, CREAM),
		box(w * 0.92, h * 0.34, l * 0.2, 0, h * 0.2, l * 0.3, 0x26324a),
		box(w + 0.08, h * 0.24, l * 0.36, 0, h * 0.26, -l * 0.12, 0x26324a),
		box(w + 0.5, 0.1, l * 0.4, 0, h * 0.42, -l * 0.12, 0x8ecae6),
		tube(0.42, 0.08, 0.9, 0, h / 2 + 0.5, -l * 0.1, 0xd9a35f),
		ball(0.52, 0, h / 2 + 1.15, -l * 0.1, 0xffb3c7),
		ball(0.14, 0, h / 2 + 1.7, -l * 0.1, RED),
		...[-0.3, 0.32].flatMap((z) => [-1, 1].map((x) => paintGeometry(new THREE.CylinderGeometry(0.4, 0.4, 0.32, 8).rotateZ(Math.PI / 2).translate((x * w) / 2, -h / 2 + 0.38, z * l), 0x1f2128))),
	];
}

/** The parts of a surprise that stand still, and the small things that change with it. */
export class SurpriseScene {
	readonly group = new THREE.Group();
	private kind: SurpriseKind;
	private cable: THREE.Mesh | undefined;
	private beam: THREE.Mesh | undefined;
	private posts: THREE.Object3D | undefined;

	constructor(def: SurpriseDef) {
		this.kind = def.kind;
		const at = new THREE.Group();
		at.position.set(def.at[0], 0, def.at[1]);
		at.rotation.y = def.heading * DEG;
		this.group.add(at);
		if (def.kind === 'train') this.addTrack(at);
		if (def.kind === 'crane') this.addCrane(at);
		if (def.kind === 'station') this.addStation(at);
		if (def.kind === 'globe') {
			const [w, h, l] = CONFIG.surprise.globe.plinth;
			at.add(meshOf([box(w, h * 0.7, l, 0, h * 0.35, 0, 0xcfcac0), box(w * 0.8, h * 0.3, l * 0.8, 0, h * 0.85, 0, 0xb5aea2), paintGeometry(new THREE.TorusGeometry(1.6, 0.2, 6, 24).rotateX(Math.PI / 2).translate(0, h + 0.1, 0), 0xf2c14e)]));
			for (const side of [0, 1]) {
				const board = sign("WORLD'S\nBIGGEST WORLD", w * 0.86, h * 0.56, '#23252e', '#ffd23f');
				board.position.set(0, h * 0.35, (side === 0 ? 1 : -1) * (l / 2 + 0.03));
				board.rotation.y = side * Math.PI;
				at.add(board);
			}
		}
		if (def.kind === 'blimp') {
			this.beam = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 0.7, 26, 16, 1, true).translate(0, 13, 0).rotateX(0.5), new THREE.MeshBasicMaterial({ color: 0xfff7c2, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, fog: false }));
			this.beam.position.set(def.trigger[0], 1.6, def.trigger[1]);
			this.group.add(this.beam);
		}
	}

	/** Moves the cable and the light. `pulse` is real time in seconds. */
	update(surprise: Surprise, main: THREE.Object3D, pulse: number): void {
		const armed = surprise.state === 'armed';
		if (this.cable) {
			const top = CONFIG.surprise.crane.height + 6;
			this.cable.visible = armed;
			const length = Math.max(0.1, top - main.position.y);
			this.cable.position.set(main.position.x, main.position.y + length / 2, main.position.z);
			this.cable.scale.y = length;
		}
		if (this.beam) {
			this.beam.visible = armed;
			this.beam.rotation.y = pulse * 0.4;
		}
		if (this.kind === 'station' && this.posts) this.posts.visible = !surprise.main.exploded;
	}

	private addTrack(at: THREE.Group): void {
		const { tunnelAt, tunnelSize } = CONFIG.surprise.train;
		const reach = tunnelAt * 2;
		const bed = new THREE.Mesh(new THREE.PlaneGeometry(4.4, reach).rotateX(-Math.PI / 2).translate(0, 0.012, 0), new THREE.MeshLambertMaterial({ color: 0x8d8378 }));
		bed.receiveShadow = true;
		const parts: Parts = [];
		for (let z = -reach / 2; z < reach / 2; z += 1.9) parts.push(box(3.2, 0.06, 0.5, 0, 0.05, z, 0x6b4a3a));
		for (const x of [-0.85, 0.85]) parts.push(box(0.16, 0.12, reach, x, 0.1, 0, STEEL));
		const rails = meshOf(parts);
		rails.castShadow = false;
		at.add(bed, rails);
		const [w, h, l] = tunnelSize;
		for (const side of [-1, 1]) {
			const hill = meshOf([box(w, h, l, 0, h / 2, 0, 0x9a9488), box(w + 1.6, h * 0.5, l * 0.9, 0, h * 0.25, side * l * 0.1, 0x7fa35f), box(w + 1, 0.7, l + 0.6, 0, h + 0.2, 0, 0x7fa35f)]);
			hill.position.z = side * tunnelAt;
			const mouth = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5), new THREE.MeshBasicMaterial({ color: 0x0c0c10 }));
			mouth.position.set(0, 2.5, side * (tunnelAt - l / 2 - 0.06));
			mouth.rotation.y = side > 0 ? Math.PI : 0;
			const arch = meshOf([box(0.7, 5.6, 0.5, -2.6, 2.8, 0, CREAM), box(0.7, 5.6, 0.5, 2.6, 2.8, 0, CREAM), box(5.9, 0.7, 0.5, 0, 5.4, 0, CREAM)]);
			arch.position.set(0, 0, side * (tunnelAt - l / 2 - 0.1));
			at.add(hill, mouth, arch);
		}
	}

	private addCrane(at: THREE.Group): void {
		const { height, reach } = CONFIG.surprise.crane;
		const top = height + 6;
		const parts: Parts = [];
		for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) parts.push(box(0.26, top, 0.26, x, top / 2, z, HAZARD));
		for (let y = 1; y < top; y += 2.2) parts.push(box(1.6, 0.16, 0.16, 0, y, 0.7, HAZARD), box(1.6, 0.16, 0.16, 0, y, -0.7, HAZARD), box(0.16, 0.16, 1.6, 0.7, y, 0, HAZARD), box(0.16, 0.16, 1.6, -0.7, y, 0, HAZARD));
		const arm = reach[1] + 3;
		parts.push(box(0.3, 0.3, arm + 10, -0.6, top, arm / 2 - 5, HAZARD), box(0.3, 0.3, arm + 10, 0.6, top, arm / 2 - 5, HAZARD), box(0.3, 0.3, arm, 0, top + 1.3, arm / 2, HAZARD));
		for (let z = -8; z < arm; z += 2.4) parts.push(box(1.4, 0.14, 0.14, 0, top, z, HAZARD));
		parts.push(box(2.6, 2.4, 3, 0, top - 0.6, -8, INK), box(1.5, 1.9, 1.9, 1.3, top - 1.5, 1, RED), box(1.54, 0.9, 1.5, 1.3, top - 1.2, 1.3, 0x26324a), box(0.3, 4, 0.3, 0, top + 2, 0, HAZARD));
		const crane = meshOf(parts);
		at.add(crane);
		this.cable = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), new THREE.MeshBasicMaterial({ color: INK }));
		this.group.add(this.cable);
	}

	private addStation(at: THREE.Group): void {
		const { canopy, canopyY } = CONFIG.surprise.station;
		const [w, , l] = canopy;
		const yard = new THREE.Mesh(new THREE.PlaneGeometry(w + 1, l + 8).rotateX(-Math.PI / 2).translate(0, 0.015, 0), new THREE.MeshLambertMaterial({ color: 0xb9b2a6 }));
		yard.receiveShadow = true;
		at.add(yard);
		const parts: Parts = [];
		for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(box(0.36, canopyY, 0.36, x * w * 0.36, canopyY / 2, z * l * 0.4, CREAM));
		for (const z of [-4, 0, 4]) parts.push(box(1.2, 0.24, 2, 0, 0.12, z, 0xcfcac0), box(0.8, 1.8, 1, 0, 1.1, z, RED), box(0.84, 0.5, 0.7, 0, 1.5, z, CREAM));
		this.posts = new THREE.Group();
		this.posts.add(meshOf(parts));
		const price = sign('GAS\n9.99', 2.6, 3, '#e5383b', '#fff6e5');
		price.position.set(w * 0.3, 5.9, l / 2 + 2.4);
		price.rotation.y = -Math.PI / 2;
		this.posts.add(price, meshOf([box(0.3, 4.6, 0.3, w * 0.3, 2.3, l / 2 + 2.4, INK)]));
		at.add(this.posts);
	}
}
