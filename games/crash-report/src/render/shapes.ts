import * as THREE from 'three';

/** Small helpers for low-poly models: each part has one flat colour. */

const colour = new THREE.Color();

/** Gives a geometry one flat colour. */
export function paintGeometry(geometry: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
	const flat = geometry.index ? geometry.toNonIndexed() : geometry;
	const count = flat.getAttribute('position').count;
	const colours = new Float32Array(count * 3);
	colour.setHex(hex);
	for (let i = 0; i < count; i++) colours.set([colour.r, colour.g, colour.b], i * 3);
	flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
	flat.deleteAttribute('uv');
	return flat;
}

/** A box with its middle at (x, y, z). */
export function box(w: number, h: number, l: number, x: number, y: number, z: number, hex: number): THREE.BufferGeometry {
	return paintGeometry(new THREE.BoxGeometry(w, h, l).translate(x, y, z), hex);
}
