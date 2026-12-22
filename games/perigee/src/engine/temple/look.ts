/** The colors, sky and materials of the Temple. */
import * as THREE from 'three';
import { createSky, surface, type SurfaceCode } from '../materials.ts';
import { createTints, type ZoneLook } from '../zone-look.ts';

type Tint = 'uStone' | 'uDark' | 'uStain' | 'uGlyph' | 'uSkyLow' | 'uSkyHigh' | 'uDust';

export const looks: readonly ZoneLook<Tint>[] = [
	{
		fog: '#5d918a', key: '#ffe0b0', above: '#b4ded4', below: '#5a6b5c',
		tints: { uStone: '#d3b48f', uDark: '#7d6c5c', uStain: '#40705c', uGlyph: '#4dffc3', uSkyLow: '#6ba89e', uSkyHigh: '#0d262e', uDust: '#e6bd85' },
	},
	{
		fog: '#8fa878', key: '#fff0c0', above: '#d3e6b8', below: '#4f6b3c',
		tints: { uStone: '#d9cba4', uDark: '#74745a', uStain: '#3f7a35', uGlyph: '#ffe07a', uSkyLow: '#b4c78c', uSkyHigh: '#1d4038', uDust: '#f6dfa0' },
	},
	{
		fog: '#7d3f2c', key: '#ffc18a', above: '#e39a78', below: '#8a3416',
		tints: { uStone: '#a9806c', uDark: '#594540', uStain: '#8a3a1e', uGlyph: '#ffb03c', uSkyLow: '#b45a35', uSkyHigh: '#1f0d12', uDust: '#ff9a52' },
	},
];

export const tints = createTints(looks[0]);

const HEADER = 'uniform vec3 uStone, uDark, uStain, uGlyph;';
const weathered = (base: 'uStone' | 'uDark') => /* glsl */ `
	float grain = steadyCloudy(vPlace.xz * 1.7 + vPlace.y * 1.3);
	float stain = steadyCloudy(vPlace.xz * 0.23 + vPlace.y * 0.31 + 7.0);
	diffuseColor.rgb = ${base} * (0.55 + grain * 0.6 + stain * 0.35);
	diffuseColor.rgb = mix(diffuseColor.rgb, uStain, smoothstep(0.55, 0.8, stain) * 0.5);
`;
/** A pulse of light that runs along the path. */
const RUNNING_LIGHT = 'totalEmissiveRadiance = uGlyph * (0.75 + 2.2 * pow(0.5 + 0.5 * sin((vPlace.z + vPlace.x) * 0.22 + uTime * 5.0), 6.0));';
const MOLTEN = /* glsl */ `
	float flow = steadyCloudy(vec2((vPlace.x + vPlace.z) * 0.9, vPlace.y * 0.35 + uTime * 1.6));
	totalEmissiveRadiance = mix(vec3(0.75, 0.07, 0.01), vec3(2.2, 0.95, 0.2), smoothstep(0.35, 0.7, flow));
`;

const templeSurface = (name: string, settings: THREE.MeshStandardMaterialParameters, code: SurfaceCode = {}) =>
	surface(`temple-${name}`, settings, { ...code, header: HEADER, uniforms: tints });

export const materials = {
	stone: templeSurface('stone', { roughness: 0.88, flatShading: true }, { color: weathered('uStone') }),
	stoneDark: templeSurface('stoneDark', { roughness: 0.92, flatShading: true }, { color: weathered('uDark') }),
	blade: templeSurface('blade', { color: '#c9b06a', roughness: 0.3, metalness: 0.85, flatShading: true }),
	leaf: templeSurface('leaf', { color: '#4f8f3c', roughness: 0.9, flatShading: true }, { color: 'diffuseColor.rgb *= 0.55 + steadyNoise(vPlace.xz * 1.4 + vPlace.y) * 0.95;' }),
	glowGlyph: templeSurface('glowGlyph', { color: '#021', emissive: '#fff' }, { glow: RUNNING_LIGHT }),
	glowGate: templeSurface('glowGate', { color: '#021', emissive: '#62ffd0', emissiveIntensity: 2.4 }),
	glowDanger: templeSurface('glowDanger', { color: '#200', emissive: '#ff3418', emissiveIntensity: 2.7 }),
	glowMolten: templeSurface('glowMolten', { color: '#210', emissive: '#fff' }, { glow: MOLTEN }),
};

export const createTempleSky = () => createSky(/* glsl */ `
	float away = abs(way.y);
	color = mix(uSkyLow, uSkyHigh, smoothstep(0.0, 0.62, away));
	float dust = cloudy(way.xz * 3.0 + way.y * 4.0 + cloudy(way.xy * 4.0));
	color = mix(color, uDust, smoothstep(0.45, 0.85, dust) * 0.5 * (1.0 - away));
	vec3 star = normalize(vec3(0.28, 0.2, -1.0));
	float close = max(dot(way, star), 0.0);
	color += vec3(1.0, 0.72, 0.36) * (pow(close, 900.0) * 5.0 + pow(close, 40.0) * 0.5);
	color += vec3(starField(way, 60.0, 0.88)) * smoothstep(0.35, 0.8, away) * 0.6;
`, { uSkyLow: tints.uSkyLow, uSkyHigh: tints.uSkyHigh, uDust: tints.uDust });
