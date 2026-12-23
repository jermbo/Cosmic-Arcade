/** Materials that both worlds share. Every surface bends with the track, so the path drops over the horizon. */
import * as THREE from 'three';

export type Uniforms = Record<string, THREE.IUniform>;

export const shared = {
	uBend: { value: new THREE.Vector2(0, -0.00012) },
	uTime: { value: 0 },
};

export const NOISE = /* glsl */ `
	float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
	float noise(vec2 p) {
		vec2 cell = floor(p), part = fract(p);
		part = part * part * (3.0 - 2.0 * part);
		return mix(mix(hash(cell), hash(cell + vec2(1, 0)), part.x),
			mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), part.x), part.y);
	}
	float cloudy(vec2 p) {
		float total = 0.0, size = 0.5;
		for (int layer = 0; layer < 3; layer++) { total += noise(p) * size; p = p * 2.03 + 17.1; size *= 0.5; }
		return total * 1.14;
	}
`;

const BENT_PLACE = /* glsl */ `
	#include <project_vertex>
	mvPosition.xy += uBend * mvPosition.z * mvPosition.z;
	gl_Position = projectionMatrix * mvPosition;
	vec4 place = vec4(transformed, 1.0);
	#ifdef USE_INSTANCING
		place = instanceMatrix * place;
	#endif
	vPlace = (modelMatrix * place).xyz;
`;

/** Detail that is smaller than a pixel sparkles when it moves. These versions fade to plain before that. */
const STEADY = /* glsl */ `
	float steadyNoise(vec2 p) { vec2 wide = fwidth(p); return mix(noise(p), 0.5, smoothstep(0.35, 1.1, max(wide.x, wide.y))); }
	float steadyCloudy(vec2 p) {
		float total = 0.0, size = 0.5;
		for (int layer = 0; layer < 3; layer++) { total += steadyNoise(p) * size; p = p * 2.03 + 17.1; size *= 0.5; }
		return total * 1.14;
	}
	/** A line of light around 0. It keeps at least the width of a pixel, and gets dimmer instead of thinner. */
	float steadyLine(float away, float width) {
		float wide = max(width, fwidth(away) * 1.2);
		return smoothstep(wide, wide * 0.4, abs(away)) * width / wide;
	}
`;

export interface SurfaceCode {
	/** May change diffuseColor. */
	color?: string;
	/** May add to totalEmissiveRadiance. */
	glow?: string;
	header?: string;
	uniforms?: Uniforms;
}

/** A standard material with extra shader code. `name` must be different for each different code. */
export function surface(name: string, settings: THREE.MeshStandardMaterialParameters, code: SurfaceCode = {}): THREE.MeshStandardMaterial {
	const material = new THREE.MeshStandardMaterial(settings);
	material.customProgramCacheKey = () => name;
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, shared, code.uniforms);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform vec2 uBend; varying vec3 vPlace;')
			.replace('#include <project_vertex>', BENT_PLACE);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>\nuniform float uTime; varying vec3 vPlace;\n${NOISE}\n${STEADY}\n${code.header ?? ''}`)
			.replace('#include <color_fragment>', `#include <color_fragment>\n${code.color ?? ''}`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${code.glow ?? ''}`);
	};
	return material;
}

const SKY_RADIUS = 2600;

/** A sky painted on the inside of a huge ball. `code` sets "vec3 color" from "vec3 way". */
export function createSky(code: string, uniforms: Uniforms): THREE.Mesh {
	const names = Object.keys(uniforms).map((name) => `uniform vec3 ${name};`).join(' ');
	const material = new THREE.ShaderMaterial({
		side: THREE.BackSide,
		depthWrite: false,
		depthTest: false,
		fog: false,
		uniforms: { ...uniforms, uTime: shared.uTime },
		vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: `varying vec3 vWay; uniform float uTime; ${names} ${NOISE}
			float starField(vec3 way, float scale, float rarity) {
				vec2 spot = vec2(atan(way.x, -way.z), asin(clamp(way.y, -1.0, 1.0))) * scale;
				vec2 cell = floor(spot);
				vec2 middle = 0.25 + 0.5 * vec2(hash(cell + 3.1), hash(cell + 7.7));
				return step(rarity, hash(cell)) * smoothstep(0.13, 0.0, length(fract(spot) - middle)) * (0.4 + 0.6 * hash(cell + 1.7));
			}
			void main() { vec3 way = normalize(vWay); vec3 color; ${code} gl_FragColor = vec4(color, 1.0); }`,
	});
	const sky = new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS, 40, 24), material);
	sky.renderOrder = -10;
	sky.frustumCulled = false;
	return sky;
}
