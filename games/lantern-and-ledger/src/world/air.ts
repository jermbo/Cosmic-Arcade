/** What floats in the light: dust, and the pale beam from the broken roof. */
import * as THREE from 'three';
import { createRandom } from '../sculpt/random.ts';

interface DustOptions {
	count: number;
	middle: THREE.Vector3;
	spread: THREE.Vector3;
	color: string;
	size: number;
	opacity: number;
}

export interface Dust {
	object: THREE.Object3D;
	drift(time: number): void;
}

export function createDust({ count, middle, spread, color, size, opacity }: DustOptions): Dust {
	const random = createRandom(count * 7 + 3);
	const places = new Float32Array(count * 3);
	const phases = new Float32Array(count);
	for (let mote = 0; mote < count; mote++) {
		places.set([middle.x + random.around(spread.x), middle.y + random.around(spread.y), middle.z + random.around(spread.z)], mote * 3);
		phases[mote] = random.between(0, 60);
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
	geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
	const uniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uOpacity: { value: opacity } };
	const material = new THREE.ShaderMaterial({
		uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		vertexShader: /* glsl */ `
			attribute float phase; uniform float uTime, uSize; varying float vShine;
			void main() {
				float at = uTime * 0.16 + phase;
				vec3 place = position + vec3(sin(at * 1.3), sin(at * 0.7 + 2.0) * 0.8, cos(at)) * 0.28;
				vec4 seen = modelViewMatrix * vec4(place, 1.0);
				vShine = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(at * 5.0), 2.0)) * smoothstep(0.25, 0.9, -seen.z);
				gl_PointSize = min(uSize * 900.0 / max(0.4, -seen.z), 9.0);
				gl_Position = projectionMatrix * seen;
			}`,
		fragmentShader: /* glsl */ `
			uniform vec3 uColor; uniform float uOpacity; varying float vShine;
			void main() {
				float edge = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
				gl_FragColor = vec4(uColor, edge * vShine * uOpacity);
			}`,
	});
	const points = new THREE.Points(geometry, material);
	points.frustumCulled = false;
	return { object: points, drift: (time) => { uniforms.uTime.value = time; } };
}

/** A beam of daylight between two points. Its edges are soft. */
export function createBeam(from: THREE.Vector3, to: THREE.Vector3, width: number, spread: number): Dust {
	const length = from.distanceTo(to);
	const geometry = new THREE.CylinderGeometry(width, spread, length, 28, 1, true);
	const uniforms = { uTime: { value: 0 } };
	const material = new THREE.ShaderMaterial({
		uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
		vertexShader: /* glsl */ `
			varying vec2 vUv; varying vec3 vNormalSeen, vToEye;
			void main() {
				vUv = uv; vec4 seen = modelViewMatrix * vec4(position, 1.0);
				vNormalSeen = normalMatrix * normal; vToEye = -seen.xyz;
				gl_Position = projectionMatrix * seen;
			}`,
		fragmentShader: /* glsl */ `
			uniform float uTime; varying vec2 vUv; varying vec3 vNormalSeen, vToEye;
			void main() {
				float soft = pow(abs(dot(normalize(vNormalSeen), normalize(vToEye))), 2.2);
				float bands = 0.72 + 0.28 * sin(vUv.x * 38.0 + uTime * 0.12) * sin(vUv.x * 13.0 - uTime * 0.07);
				float ends = smoothstep(0.0, 0.5, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
				float apart = smoothstep(1.2, 3.6, length(vToEye)); // no wall of fog when you stand in the beam
				gl_FragColor = vec4(vec3(0.62, 0.84, 0.88), soft * bands * ends * apart * 0.12);
			}`,
	});
	const beam = new THREE.Mesh(geometry, material);
	beam.position.copy(from).lerp(to, 0.5);
	beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize());
	return { object: beam, drift: (time) => { uniforms.uTime.value = time; } };
}
