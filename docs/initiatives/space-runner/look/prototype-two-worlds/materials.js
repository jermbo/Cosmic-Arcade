// Materials that both worlds share. Every surface bends with the track, so long runs sweep in curves.
import * as THREE from "three";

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
  vec3 tint(float r, float g, float b) { return pow(vec3(r, g, b), vec3(2.2)); } // picked as screen colors
  float cloudy(vec2 p) {
    float total = 0.0, size = 0.5;
    for (int layer = 0; layer < 4; layer++) { total += noise(p) * size; p = p * 2.03 + 17.1; size *= 0.5; }
    return total;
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

// colorCode may change diffuseColor. glowCode may add to totalEmissiveRadiance.
export function surface(name, settings, { colorCode = "", glowCode = "", header = "", uniforms = {} } = {}) {
  const material = new THREE.MeshStandardMaterial(settings);
  material.customProgramCacheKey = () => name;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uBend; varying vec3 vPlace;")
      .replace("#include <project_vertex>", BENT_PLACE);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uTime; varying vec3 vPlace;\n${NOISE}\n${header}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${colorCode}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${glowCode}`);
  };
  return material;
}

// A sky painted on the inside of a huge ball. code must set "vec3 color" from "vec3 way".
export function createSky(code) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uTime: shared.uTime },
    vertexShader: "varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vWay; uniform float uTime; ${NOISE}
      float starField(vec3 way, float scale, float rarity) {
        vec2 spot = vec2(atan(way.x, -way.z), asin(clamp(way.y, -1.0, 1.0))) * scale;
        vec2 cell = floor(spot); float luck = hash(cell);
        vec2 middle = 0.25 + 0.5 * vec2(hash(cell + 3.1), hash(cell + 7.7));
        return step(rarity, luck) * smoothstep(0.13, 0.0, length(fract(spot) - middle)) * (0.4 + 0.6 * hash(cell + 1.7));
      }
      void main() { vec3 way = normalize(vWay); vec3 color; ${code} gl_FragColor = vec4(color, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 32), material);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}
