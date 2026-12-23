/** The colors, sky and materials of the Ring. */
import * as THREE from 'three';
import { PATH_HALF } from '../../core/tuning.ts';
import { createSky, NOISE, surface, type SurfaceCode } from '../materials.ts';
import { createTints, type ZoneLook } from '../zone-look.ts';

type Tint = 'uDeep' | 'uPale' | 'uFieldDark' | 'uFieldPale' | 'uSkyLow' | 'uSkyHigh' | 'uHaze';

export const looks: readonly ZoneLook<Tint>[] = [
	{
		fog: '#21495f', key: '#ffe6d2', above: '#9cc9e6', below: '#16303f',
		tints: { uDeep: '#296185', uPale: '#ade0f2', uFieldDark: '#0f304d', uFieldPale: '#80bddb', uSkyLow: '#214a61', uSkyHigh: '#050d1a', uHaze: '#406b8c' },
	},
	{
		fog: '#3f5a57', key: '#f3f2d2', above: '#b6d2c4', below: '#1f302e',
		tints: { uDeep: '#33575a', uPale: '#c9ddd2', uFieldDark: '#152a2d', uFieldPale: '#8db0a4', uSkyLow: '#4b6b64', uSkyHigh: '#08130f', uHaze: '#7c9c84' },
	},
	{
		fog: '#74453f', key: '#ffd2a6', above: '#f0b8a0', below: '#3c1e28',
		tints: { uDeep: '#7d4553', uPale: '#ffd9c4', uFieldDark: '#3b1c2c', uFieldPale: '#dc9c84', uSkyLow: '#95564a', uSkyHigh: '#190b17', uHaze: '#c97a5c' },
	},
];

export const tints = createTints(looks[0]);

/** World z of the edge of the sunrise. Everything behind it burns gold. */
export const sunEdge = { value: 6 };

const HEADER = 'uniform float uSunEdge; uniform vec3 uDeep, uPale, uFieldDark, uFieldPale;';
const SUNLIT = /* glsl */ `
	float wavyEdge = uSunEdge + (noise(vPlace.xz * 0.3 + uTime) - 0.5) * 3.0;
	float sunlit = smoothstep(wavyEdge - 0.4, wavyEdge + 2.6, vPlace.z);
	diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.0, 0.24, 0.03) + vec3(0.22, 0.03, 0.0), sunlit * 0.94);
	totalEmissiveRadiance += vec3(1.0, 0.17, 0.01) * sunlit * 0.42 + vec3(1.0, 0.61, 0.22) * exp(-abs(vPlace.z - wavyEdge) * 1.7) * 1.3;
`;

function sunlitSurface(name: string, settings: THREE.MeshStandardMaterialParameters, { color, glow = '' }: SurfaceCode = {}) {
	return surface(`ring-${name}`, settings, { color, glow: SUNLIT + glow, header: HEADER, uniforms: { ...tints, uSunEdge: sunEdge } });
}

export const materials = {
	path: sunlitSurface('path', { color: '#fff', roughness: 0.5, metalness: 0.05 }, {
		color: /* glsl */ `
			float streaks = steadyNoise(vec2(vPlace.x * 5.0, vPlace.z * 0.12)) * 0.6 + steadyNoise(vec2(vPlace.x * 17.0, vPlace.z * 0.3)) * 0.4;
			diffuseColor.rgb = mix(uDeep, uPale, streaks * 0.8);
		`,
		glow: /* glsl */ `
			float dash = fract(vPlace.z * 0.16), dashEdge = fwidth(vPlace.z * 0.16);
			float dashes = mix(smoothstep(0.42 - dashEdge, 0.42 + dashEdge, dash), 0.58, smoothstep(0.2, 0.6, dashEdge));
			float laneLine = steadyLine(abs(vPlace.x) - 1.25, 0.05) * dashes;
			float rim = steadyLine(abs(vPlace.x) - ${(PATH_HALF - 0.15).toFixed(2)}, 0.15);
			totalEmissiveRadiance += vec3(0.17, 0.83, 1.0) * (laneLine * 0.5 + rim * 1.4) * step(-0.05, vPlace.y);
		`,
	}),
	field: sunlitSurface('field', { color: '#fff', roughness: 0.85 }, {
		color: /* glsl */ `
			float bandAt = vPlace.x + (steadyNoise(vPlace.xz * 0.02) - 0.5) * 3.0;
			float bands = steadyNoise(vec2(bandAt * 0.11, 3.0)) * 0.55 + steadyNoise(vec2(bandAt * 0.41, 9.0)) * 0.3 + steadyNoise(vec2(bandAt * 1.7, 5.0)) * 0.15;
			float grain = steadyNoise(vPlace.xz * vec2(0.9, 0.35));
			diffuseColor.rgb = mix(uFieldDark, uFieldPale, smoothstep(0.28, 0.78, bands) * (0.55 + grain * 0.6));
		`,
		glow: /* glsl */ `
			vec2 speck = vPlace.xz * 3.0;
			float glint = step(0.97, hash(floor(speck))) * smoothstep(0.3, 0.05, length(fract(speck) - 0.5)) * smoothstep(0.45, 0.8, steadyNoise(vPlace.xz * 0.7 + uTime * 2.0));
			totalEmissiveRadiance += uPale * glint * 1.8 * (1.0 - smoothstep(0.1, 0.4, max(fwidth(speck.x), fwidth(speck.y))));
		`,
	}),
	ice: sunlitSurface('ice', { color: '#fff', roughness: 0.32, metalness: 0.05, flatShading: true }, { color: 'diffuseColor.rgb = mix(uFieldPale, uPale, 0.55);' }),
	crystal: sunlitSurface('crystal', { color: '#d9f4ff', roughness: 0.12, metalness: 0.1, flatShading: true, emissive: '#2f86a8', emissiveIntensity: 0.35 }),
	hull: sunlitSurface('hull', { color: '#8d98a3', roughness: 0.45, metalness: 0.4, flatShading: true }, {
		color: 'diffuseColor.rgb *= 0.5 + steadyCloudy(vPlace.xy * 1.3 + vPlace.z * 0.7) * 0.95;',
	}),
	hullDark: sunlitSurface('hullDark', { color: '#39434e', roughness: 0.6, metalness: 0.4, flatShading: true }),
	glowWarn: sunlitSurface('glowWarn', { color: '#200', emissive: '#ff5a1f', emissiveIntensity: 2.6 }),
	glowCool: sunlitSurface('glowCool', { color: '#012', emissive: '#55e2ff', emissiveIntensity: 1.9 }),
};
export type RingMaterial = keyof typeof materials;

export function createRingSky(): THREE.Object3D {
	const sky = createSky(/* glsl */ `
		color = mix(uSkyLow, uSkyHigh, smoothstep(-0.02, 0.42, way.y));
		color += uHaze * cloudy(way.xy * 3.0 + way.z) * 0.28 * clamp(way.y * 1.5, 0.0, 1.0);
		color += vec3(starField(way, 46.0, 0.9) * 0.8 + starField(way, 95.0, 0.86) * 0.35);
	`, { uSkyLow: tints.uSkyLow, uSkyHigh: tints.uSkyHigh, uHaze: tints.uHaze });
	sky.add(createPlanet());
	return sky;
}

function createPlanet() {
	const material = new THREE.ShaderMaterial({
		depthWrite: false,
		fog: false,
		transparent: true,
		vertexShader: 'varying vec3 vSpot; varying vec3 vFace; void main() { vSpot = position; vFace = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: /* glsl */ `varying vec3 vSpot; varying vec3 vFace; ${NOISE}
			vec3 tint(float r, float g, float b) { return pow(vec3(r, g, b), vec3(2.2)); }
			void main() {
				vec3 spot = normalize(vSpot);
				float swirl = cloudy(vec2(atan(spot.x, spot.z) * 5.0, spot.y * 16.0));
				float belt = spot.y * 8.5 + (swirl - 0.5) * 0.9;
				vec3 color = mix(tint(0.78, 0.47, 0.36), tint(0.98, 0.86, 0.7), smoothstep(0.2, 0.8, noise(vec2(belt, 2.0))));
				color = mix(color, tint(0.55, 0.3, 0.33), smoothstep(0.55, 0.9, noise(vec2(belt * 4.3 + swirl, 8.0))) * 0.5);
				float storm = smoothstep(0.17, 0.05, length((spot.xy - vec2(0.3, -0.2)) * vec2(0.8, 1.9)) + (swirl - 0.5) * 0.06);
				color = mix(color, tint(1.0, 0.72, 0.5), storm);
				float light = smoothstep(-0.25, 0.85, dot(vFace, normalize(vec3(0.75, 0.35, 0.6))));
				float rim = pow(1.0 - max(vFace.z, 0.0), 3.0);
				color = color * (0.05 + light * 0.95) + tint(1.0, 0.75, 0.55) * rim * light * 0.7;
				gl_FragColor = vec4(color, smoothstep(0.0, 0.05, vFace.z));
			}`,
	});
	const planet = new THREE.Mesh(new THREE.SphereGeometry(640, 56, 40), material);
	planet.position.set(-330, 400, -1500);
	planet.rotation.set(0.25, 0, 0.38);
	planet.renderOrder = -9;
	planet.frustumCulled = false;
	return planet;
}
