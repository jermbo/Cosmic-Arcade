/** What the ruin and the shop have in common. */
import type * as THREE from 'three';

/** What the player does with the view this frame. Angles are in radians. */
export interface Glance {
	/** The way the player stands. Only the ruin can turn. */
	heading: number;
	/** A look to the side and up, on top of the heading. */
	aside: number;
	up: number;
}

export interface Place {
	scene: THREE.Scene;
	exposure: number;
	glow: number;
	/** The vertical angle of view for this shape of screen. */
	fieldOfView(aspect: number): number;
	update(camera: THREE.PerspectiveCamera, glance: Glance, time: number, seconds: number): void;
}
