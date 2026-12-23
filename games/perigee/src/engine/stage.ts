/** The renderer, the camera, the glow, and how sharp the picture is. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { hasPower } from '../core/powers.ts';
import { SPEED } from '../core/tuning.ts';
import type { Run } from '../core/types.ts';
import { FLOOR } from './rig.ts';
import type { World } from './world.ts';

export type Quality = 'auto' | 'high' | 'light';

const SHARPNESS = { auto: 1.75, high: 2, light: 1, least: 0.85 };
const SLOW_FRAME = 1 / 42;
const FRAMES_TO_JUDGE = 75;

export type ViewName = 'chase' | 'title' | 'locker';
interface Framing {
	height: number;
	back: number;
	tilt: number;
	/** Degrees from top to bottom. */
	view: number;
	/** Walks around the hero, in radians. 0 is right behind. */
	around?: number;
	/** Moves the picture, in shares of the screen, so a menu does not cover the hero. */
	shift?: readonly [number, number];
}
/** For screens that are taller than wide, and wider than tall. */
const VIEWS: Record<ViewName, { tall: Framing; wide: Framing }> = {
	chase: {
		tall: { height: 4.3, back: 7.4, tilt: -0.2, view: 76 },
		wide: { height: 3.5, back: 6.6, tilt: -0.13, view: 60 },
	},
	title: {
		tall: { height: 3.6, back: 6.2, tilt: -0.17, view: 72, shift: [0, -0.17] },
		wide: { height: 2.9, back: 5.4, tilt: -0.1, view: 58, shift: [0.2, 0] },
	},
	locker: {
		tall: { height: 1.8, back: 5.3, tilt: -0.1, view: 54, around: 1.2, shift: [0, -0.24] },
		wide: { height: 1.6, back: 3.8, tilt: -0.08, view: 50, around: 1.2, shift: [0.22, 0] },
	},
};

export class Stage {
	readonly camera = new THREE.PerspectiveCamera(62, 1, 0.4, 5000);
	/** Off for players who want less motion. */
	allowsShake = true;
	private readonly renderer: THREE.WebGLRenderer;
	private readonly composer: EffectComposer;
	private readonly picture: RenderPass;
	private readonly glow: UnrealBloomPass;
	private quality: Quality = 'auto';
	private viewName: ViewName = 'chase';
	private sharpness = 1;
	private shake = 0;
	private cameraAcross = 0;
	private frames = 0;
	private watched = 0;
	/** The speed and sharpness before the last change, to see if the change helped. */
	private before: { average: number; sharpness: number } | null = null;
	private isSettled = false;

	constructor(canvas: HTMLCanvasElement) {
		this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFShadowMap;
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
		this.picture = new RenderPass(new THREE.Scene(), this.camera);
		this.glow = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.55, 0.9);
		this.composer.addPass(this.picture);
		this.composer.addPass(this.glow);
		this.composer.addPass(new OutputPass());
		this.setQuality('auto');
	}

	setQuality(quality: Quality) {
		this.quality = quality;
		this.sharpness = Math.min(window.devicePixelRatio || 1, SHARPNESS[quality]);
		this.frames = 0;
		this.watched = 0;
		this.before = null;
		this.isSettled = false;
		this.fit();
	}

	fit() {
		const { innerWidth: width, innerHeight: height } = window;
		this.renderer.setPixelRatio(this.sharpness);
		this.renderer.setSize(width, height, false);
		this.composer.setPixelRatio(this.sharpness);
		this.composer.setSize(width, height);
		this.camera.aspect = width / height;
		this.aim();
	}

	setView(name: ViewName) {
		this.viewName = name;
		this.aim();
	}

	private aim() {
		const { view, shift: [right, down] = [0, 0] } = this.framing;
		const { innerWidth: width, innerHeight: height } = window;
		this.camera.fov = view;
		this.camera.setViewOffset(width, height, -right * width, -down * height, width, height);
	}

	show(world: World) {
		this.picture.scene = world.scene;
		this.renderer.toneMappingExposure = world.exposure;
		this.glow.strength = world.glow;
		world.rig.root.add(this.camera);
	}

	/** Gets the shaders of a world ready before it is on the screen. */
	async warmUp(world: World) {
		// The world is drawn into the target of the composer, and that needs its own shaders.
		this.renderer.setRenderTarget(this.composer.readBuffer);
		const isReady = this.renderer.compileAsync(world.scene, this.camera);
		this.renderer.setRenderTarget(null);
		await isReady;
		this.rehearse(world);
	}

	/** Draws everything once where nobody sees it. That sends all shapes to the graphics chip before the run. */
	private rehearse(world: World) {
		const hidden: THREE.Object3D[] = [];
		world.scene.traverse((object) => { if (!object.visible) hidden.push(object); });
		for (const object of hidden) object.visible = true;
		this.renderer.setRenderTarget(this.composer.readBuffer);
		this.renderer.render(world.scene, this.camera);
		this.renderer.setRenderTarget(null);
		for (const object of hidden) object.visible = false;
	}

	jolt(power: number) {
		if (this.allowsShake) this.shake = Math.max(this.shake, power);
	}

	follow(run: Run, seconds: number) {
		const { height, back, tilt, view, around = 0 } = this.framing;
		this.shake *= Math.exp(-6 * seconds);
		const wobble = () => (Math.random() - 0.5) * this.shake;
		this.cameraAcross += (run.across * 0.62 - this.cameraAcross) * (1 - Math.exp(-18 * seconds));
		const rise = Math.max(0, run.height) * 0.45;
		this.camera.position.set(this.cameraAcross + Math.sin(around) * back + wobble(), FLOOR + height + rise + wobble(), Math.cos(around) * back);
		this.camera.rotation.set(tilt, around, this.allowsShake ? -run.acrossSpeed * 0.0035 : 0, 'YXZ');
		const push = hasPower(run, 'surge') ? 16 : (run.speed - SPEED.start) * 0.45;
		this.camera.fov += (view + push - this.camera.fov) * (1 - Math.exp(-3 * seconds));
		this.camera.updateProjectionMatrix();
	}

	draw() {
		this.composer.render();
	}

	/** A slow phone gets a softer picture instead of a stutter. */
	watchSpeed(seconds: number) {
		if (this.quality !== 'auto' || this.isSettled || seconds > 0.2) return;
		this.frames += 1;
		this.watched += seconds;
		if (this.frames < FRAMES_TO_JUDGE) return;
		const average = this.watched / this.frames;
		this.frames = 0;
		this.watched = 0;
		this.judge(average);
	}

	private judge(average: number) {
		const { before } = this;
		// A softer picture did not help, so something else holds the speed (like a phone that saves power).
		if (before && average > before.average * 0.93) {
			this.isSettled = true;
			return this.setSharpness(before.sharpness);
		}
		this.before = null;
		if (average < SLOW_FRAME || this.sharpness <= SHARPNESS.least) return;
		this.before = { average, sharpness: this.sharpness };
		this.setSharpness(Math.max(SHARPNESS.least, this.sharpness * 0.8));
	}

	private setSharpness(sharpness: number) {
		this.sharpness = sharpness;
		this.fit();
	}

	private get framing() {
		return this.camera.aspect < 1 ? VIEWS[this.viewName].tall : VIEWS[this.viewName].wide;
	}
}
