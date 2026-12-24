/** Draws a place on the canvas: size, glow, and the last touch of color. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Place } from '../world/place.ts';

const SHARPEST = 1.75;
const SOFTEST = 0.9;
const SLOW_FRAME_SECONDS = 0.045;

/** Dark edges, a little film grain (it also hides color bands in the dark), and the fade between places. */
const FINISH_SHADER = {
	uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uShade: { value: 0 }, uAspect: { value: 1 } },
	vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
	fragmentShader: /* glsl */ `
		uniform sampler2D tDiffuse; uniform float uTime, uShade, uAspect; varying vec2 vUv;
		float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
		void main() {
			vec3 color = texture2D(tDiffuse, vUv).rgb;
			vec2 away = (vUv - 0.5) * vec2(mix(1.0, uAspect, 0.35), 1.0);
			float distance = length(away);
			color *= 1.0 - smoothstep(0.38, 0.95, distance) * 0.6;
			color *= 1.0 - smoothstep(0.75 - uShade * 1.1, 1.05 - uShade * 1.05, distance + uShade * 0.35);
			color += (grain(gl_FragCoord.xy) - 0.5) * 0.022;
			gl_FragColor = vec4(color, 1.0);
		}`,
};

export interface Stage {
	renderer: THREE.WebGLRenderer;
	camera: THREE.PerspectiveCamera;
	show(place: Place): void;
	fit(): void;
	/** 0 is clear, 1 is fully dark. */
	shade(amount: number): void;
	draw(time: number): void;
	/** A slow phone gets a softer picture instead of a stutter. */
	watchSpeed(seconds: number): void;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;

	const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 60);
	const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
	const picture = new RenderPass(new THREE.Scene(), camera);
	const glow = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.6, 0.9);
	const finish = new ShaderPass(FINISH_SHADER);
	for (const pass of [picture, glow, new OutputPass(), finish]) composer.addPass(pass);

	let sharpness = Math.min(devicePixelRatio || 1, SHARPEST);
	let place: Place | undefined;
	let frames = 0;
	let slowFrames = 0;

	const fit = () => {
		const { clientWidth: width, clientHeight: height } = canvas.parentElement!;
		if (!width || !height) return;
		renderer.setPixelRatio(sharpness);
		renderer.setSize(width, height, false);
		composer.setPixelRatio(sharpness);
		composer.setSize(width, height);
		camera.aspect = width / height;
		camera.fov = place ? place.fieldOfView(camera.aspect) : camera.fov;
		camera.updateProjectionMatrix();
		finish.uniforms.uAspect.value = camera.aspect;
	};

	return {
		renderer,
		camera,
		fit,
		show(next) {
			place = next;
			picture.scene = next.scene;
			renderer.toneMappingExposure = next.exposure;
			glow.strength = next.glow;
			next.scene.add(camera);
			fit();
		},
		shade: (amount) => { finish.uniforms.uShade.value = amount; },
		draw(time) {
			finish.uniforms.uTime.value = time % 10;
			composer.render();
		},
		watchSpeed(seconds) {
			frames += 1;
			if (seconds > SLOW_FRAME_SECONDS) slowFrames += 1;
			if (frames < 60) return;
			if (slowFrames > 35 && sharpness > SOFTEST) {
				sharpness = Math.max(SOFTEST, sharpness * 0.82);
				fit();
			}
			frames = 0;
			slowFrames = 0;
		},
	};
}
