// RING RIDER: a light board, the icy rings of a giant planet, and a sunrise that wants to catch you.
import * as THREE from "three";
import { createFigure, poseFigure, poses, waveScarf } from "./figure.js";
import { chippedBox, createConveyor, createKit, createViews, placeHazard, roughStone } from "./building-kit.js";
import { createSky, NOISE, surface } from "./materials.js";
import { addLight, createWorldBase, scatterStones, trackPoint } from "./world-base.js";

const PATH_WIDTH = 8.4;
const PIECE_LENGTH = 130;

const sunEdge = { value: 6 };
// Everything behind the edge of the sunrise burns gold.
const SUNLIT = {
  header: "uniform float uSunEdge;",
  uniforms: { uSunEdge: sunEdge },
  glowCode: /* glsl */ `
    float wavyEdge = uSunEdge + (noise(vPlace.xz * 0.3 + uTime) - 0.5) * 3.0;
    float sunlit = smoothstep(wavyEdge - 0.4, wavyEdge + 2.6, vPlace.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, tint(1.0, 0.62, 0.3), sunlit * 0.7);
    totalEmissiveRadiance += tint(1.0, 0.5, 0.16) * sunlit * 0.55 + tint(1.0, 0.8, 0.5) * exp(-abs(vPlace.z - wavyEdge) * 1.7) * 1.3;
  `,
};
const sunlitSurface = (name, settings, colorCode = "", glowCode = "") =>
  surface(`ring-${name}`, settings, { ...SUNLIT, colorCode, glowCode: SUNLIT.glowCode + glowCode });

const materials = {
  path: sunlitSurface("path", { color: "#8fc4d8", roughness: 0.5, metalness: 0.05 }, /* glsl */ `
    float streaks = noise(vec2(vPlace.x * 5.0, vPlace.z * 0.12)) * 0.6 + noise(vec2(vPlace.x * 17.0, vPlace.z * 0.3)) * 0.4;
    float cracks = smoothstep(0.012, 0.002, abs(cloudy(vPlace.xz * vec2(0.42, 0.24)) - 0.47)) * smoothstep(0.35, 0.6, noise(vPlace.xz * 0.35));
    diffuseColor.rgb = mix(tint(0.16, 0.38, 0.52), tint(0.68, 0.88, 0.95), streaks * 0.75);
    diffuseColor.rgb = mix(diffuseColor.rgb, tint(0.9, 0.98, 1.0), cracks * 0.45);
  `, /* glsl */ `
    float laneLine = smoothstep(0.05, 0.02, abs(abs(vPlace.x) - 1.25)) * step(0.42, fract(vPlace.z * 0.16));
    float rim = smoothstep(0.16, 0.05, abs(abs(vPlace.x) - ${(PATH_WIDTH / 2 - 0.15).toFixed(2)}));
    totalEmissiveRadiance += tint(0.45, 0.92, 1.0) * (laneLine * 0.5 + rim * 1.5) * step(-0.05, vPlace.y);
  `),
  field: sunlitSurface("field", { color: "#ffffff", roughness: 0.85 }, /* glsl */ `
    float across = vPlace.x + (cloudy(vPlace.xz * 0.02) - 0.5) * 3.0;
    float bands = noise(vec2(across * 0.11, 3.0)) * 0.55 + noise(vec2(across * 0.41, 9.0)) * 0.3 + noise(vec2(across * 1.7, 5.0)) * 0.15;
    float grain = cloudy(vPlace.xz * vec2(0.9, 0.35));
    diffuseColor.rgb = mix(tint(0.06, 0.19, 0.3), tint(0.5, 0.74, 0.86), smoothstep(0.28, 0.78, bands) * (0.55 + grain * 0.7));
  `, /* glsl */ `
    vec2 speck = vPlace.xz * 3.0;
    float glint = step(0.97, hash(floor(speck))) * smoothstep(0.3, 0.05, length(fract(speck) - 0.5)) * smoothstep(0.45, 0.8, noise(vPlace.xz * 0.7 + uTime * 2.0));
    totalEmissiveRadiance += tint(0.75, 0.93, 1.0) * glint * 1.6;
  `),
  ice: sunlitSurface("ice", { color: "#a9d3e4", roughness: 0.3, metalness: 0.05, flatShading: true }),
  crystal: sunlitSurface("crystal", { color: "#d9f4ff", roughness: 0.12, metalness: 0.1, flatShading: true, emissive: "#2f86a8", emissiveIntensity: 0.35 }),
  hull: sunlitSurface("hull", { color: "#8d98a3", roughness: 0.45, metalness: 0.5, flatShading: true }, /* glsl */ `
    float scorch = cloudy(vPlace.xy * 1.3 + vPlace.z * 0.7);
    diffuseColor.rgb *= 0.45 + scorch * 0.95;
  `),
  hullDark: sunlitSurface("hullDark", { color: "#39434e", roughness: 0.6, metalness: 0.5, flatShading: true }),
  glowWarn: sunlitSurface("glowWarn", { color: "#200", emissive: "#ff5a1f", emissiveIntensity: 2.6 }),
  glowCool: sunlitSurface("glowCool", { color: "#012", emissive: "#55e2ff", emissiveIntensity: 1.9 }),
};

// --- Things on the path ----------------------------------------------------

const hazardModels = {
  low() {
    const kit = createKit(materials);
    for (const [x, tall, lean] of [[-0.95, 0.85, 0.25], [-0.5, 1.15, 0.05], [0, 0.95, -0.12], [0.45, 1.2, -0.05], [0.95, 0.8, -0.3]]) {
      kit.add("crystal", new THREE.CylinderGeometry(0.02, 0.3, tall, 5), { at: [x, tall / 2 - 0.05, -0.5 + lean], turn: [lean * 0.7, x * 3, lean] });
    }
    kit.add("glowWarn", chippedBox(2.3, 0.09, 0.16, 0.03), { at: [0, 0.05, 0.05] });
    return kit.build();
  },
  high() {
    const kit = createKit(materials);
    kit.add("hull", chippedBox(2.5, 0.95, 0.8, 0.1), { at: [0, 2.05, -0.6] });
    for (const x of [-0.8, 0, 0.8]) kit.add("hullDark", chippedBox(0.3, 1.1, 0.95, 0.06), { at: [x, 2.05, -0.6], turn: [0, 0, 0.35] });
    for (const x of [-1.2, 1.2]) kit.add("hullDark", new THREE.CylinderGeometry(0.06, 0.09, 1.7, 6), { at: [x, 0.8, -0.6] });
    kit.add("glowWarn", chippedBox(2.4, 0.1, 0.1, 0.03), { at: [0, 1.52, -0.16] });
    return kit.build();
  },
  hullBlock() {
    const kit = createKit(materials);
    kit.add("hull", chippedBox(2.15, 3.7, 2.8, 0.3), { at: [0, 1.7, -1.7], turn: [0.05, 0.08, 0.04] });
    for (const y of [0.8, 1.7, 2.6]) kit.add("hullDark", chippedBox(2.3, 0.22, 2.95, 0.05), { at: [0, y, -1.7], turn: [0.05, 0.08, 0.04] });
    kit.add("hullDark", chippedBox(1.1, 0.7, 0.2, 0.08), { at: [0.1, 2.15, -0.25] });
    for (const x of [-0.85, 0.85]) kit.add("glowWarn", chippedBox(0.1, 2.3, 0.1, 0.03), { at: [x, 1.6, -0.22] });
    kit.add("hullDark", new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), { at: [-0.6, 4.1, -2], turn: [0.2, 0, 0.3] });
    return kit.build();
  },
  iceBlock() {
    const kit = createKit(materials);
    kit.add("ice", roughStone(3), { at: [0, 1.4, -1.7], turn: [0, 0.6, 0.1], size: [1.1, 2.5, 1.5] });
    kit.add("ice", roughStone(8), { at: [0.55, 0.7, -0.9], turn: [0, 0, -0.3], size: [0.65, 1.2, 0.7] });
    kit.add("crystal", new THREE.CylinderGeometry(0.02, 0.35, 2.2, 5), { at: [-0.7, 1.3, -0.8], turn: [0.2, 0, 0.28] });
    kit.add("glowWarn", chippedBox(2.2, 0.09, 0.16, 0.03), { at: [0, 0.05, 0.05] });
    return kit.build();
  },
  ramp() {
    const wedge = new THREE.Shape().moveTo(0, -0.1).lineTo(6, -0.1).lineTo(6, 1.75).closePath();
    const geometry = new THREE.ExtrudeGeometry(wedge, { depth: 2.3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-1.15, 0, 0);
    const kit = createKit(materials).add("ice", geometry);
    const slope = Math.atan2(1.85, 6);
    for (const step of [1.2, 2.6, 4, 5.4]) {
      for (const side of [-1, 1]) {
        kit.add("glowCool", new THREE.BoxGeometry(0.95, 0.05, 0.2), { at: [side * 0.38, step * Math.tan(slope) - 0.05, -step], turn: [slope, side * -0.5, 0] });
      }
    }
    return kit.build();
  },
};
const modelOf = (hazard) => (hazard.kind !== "block" ? hazard.kind : hazard.id % 3 ? "hullBlock" : "iceBlock");

// --- Scenery beside the path ---------------------------------------------------

function createPiece(index) {
  const piece = new THREE.Group();
  let seed = index * 97 + 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spread = { length: PIECE_LENGTH, random };
  piece.add(scatterStones(roughStone(2), materials.ice, { ...spread, count: 90, nearest: 5.6, farthest: 70, low: -1.6, high: 0.4, smallest: 0.2, largest: 5 }));
  piece.add(scatterStones(roughStone(5), materials.ice, { ...spread, count: 40, nearest: 8, farthest: 80, low: 1, high: 15, smallest: 0.12, largest: 2.6 }));
  piece.add(index % 2 ? createWreckRibs() : createDerelict(index));
  return piece;
}

// The broken ribs of a freighter: you ride right through them.
function createWreckRibs() {
  const kit = createKit(materials);
  [0, 9, 18, 27].forEach((back, index) => {
    const reach = [Math.PI, Math.PI * 0.82, Math.PI, Math.PI * 0.6][index];
    kit.add("hull", new THREE.TorusGeometry(8.6, 0.42, 5, 22, reach), { at: [0, -0.8, -40 - back], turn: [0, 0, index === 3 ? 1.2 : 0] });
    kit.add("glowWarn", new THREE.TorusGeometry(8.1, 0.05, 4, 22, reach), { at: [0, -0.8, -39.8 - back], turn: [0, 0, index === 3 ? 1.2 : 0] });
  });
  for (const angle of [0.5, 1.15, 2.2, 2.75]) {
    kit.add("hullDark", chippedBox(0.5, 0.3, 30, 0.1), { at: [Math.cos(angle) * 8.8, Math.sin(angle) * 8.8 - 0.8, -54], turn: [0, 0, angle] });
  }
  return kit.build();
}

// A dead ship, half sunk into the ring.
function createDerelict(index) {
  const kit = createKit(materials);
  const side = index % 4 ? -1 : 1;
  kit.add("hull", new THREE.CylinderGeometry(5, 6.5, 44, 9), { turn: [Math.PI / 2, 0, 0] });
  for (const z of [-18, -9, 0, 9, 18]) kit.add("hullDark", new THREE.CylinderGeometry(6.9, 6.9, 1.6, 9), { at: [0, 0, z], turn: [Math.PI / 2, 0, 0] });
  kit.add("hull", chippedBox(5, 7, 11, 0.8), { at: [0, 7, 10] });
  kit.add("hullDark", chippedBox(24, 0.9, 9, 0.3), { at: [0, 1, 6], turn: [0, 0, 0.15] });
  kit.add("glowCool", chippedBox(5.1, 0.3, 6, 0.1), { at: [0, 8.6, 10] });
  const ship = kit.build();
  ship.position.set(side * 30, 3, -70);
  ship.rotation.set(0.12, side * 0.5, side * 0.35);
  return ship;
}

function createPlanet() {
  const material = new THREE.ShaderMaterial({
    depthWrite: false, fog: false, transparent: true,
    vertexShader: "varying vec3 vSpot; varying vec3 vFace; void main() { vSpot = position; vFace = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 vSpot; varying vec3 vFace; ${NOISE}
      void main() {
        vec3 spot = normalize(vSpot);
        float swirl = cloudy(vec2(atan(spot.x, spot.z) * 5.0, spot.y * 16.0));
        float belt = spot.y * 8.5 + (swirl - 0.5) * 0.9;
        float broad = noise(vec2(belt, 2.0)), fine = noise(vec2(belt * 4.3 + swirl, 8.0));
        vec3 color = mix(tint(0.78, 0.47, 0.36), tint(0.98, 0.86, 0.7), smoothstep(0.2, 0.8, broad));
        color = mix(color, tint(0.55, 0.3, 0.33), smoothstep(0.55, 0.9, fine) * 0.5);
        float storm = smoothstep(0.17, 0.05, length((spot.xy - vec2(0.3, -0.2)) * vec2(0.8, 1.9)) + (swirl - 0.5) * 0.06);
        color = mix(color, tint(1.0, 0.72, 0.5), storm);
        float light = smoothstep(-0.25, 0.85, dot(vFace, normalize(vec3(0.75, 0.35, 0.6))));
        float edge = pow(1.0 - max(vFace.z, 0.0), 3.0);
        color = color * (0.05 + light * 0.95) + tint(1.0, 0.75, 0.55) * edge * light * 0.7;
        gl_FragColor = vec4(color, smoothstep(0.0, 0.05, vFace.z));
      }`,
  });
  const planet = new THREE.Mesh(new THREE.SphereGeometry(640, 64, 48), material);
  planet.position.set(-330, 400, -1500);
  planet.rotation.set(0.25, 0, 0.38);
  planet.renderOrder = -9;
  planet.frustumCulled = false;
  return planet;
}

function createBoard() {
  const outline = new THREE.Shape().moveTo(0, 1.25).quadraticCurveTo(0.36, 0.95, 0.34, 0.2)
    .quadraticCurveTo(0.34, -0.8, 0.2, -1.1).lineTo(-0.2, -1.1).quadraticCurveTo(-0.34, -0.8, -0.34, 0.2).quadraticCurveTo(-0.36, 0.95, 0, 1.25);
  const deck = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2 }).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#eef3f6", roughness: 0.25, metalness: 0.4 }));
  deck.castShadow = true;
  const light = new THREE.Mesh(new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2).scale(1.12, 1, 1.05),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#58e6ff").multiplyScalar(1.6), side: THREE.DoubleSide }));
  light.position.y = -0.07;
  const board = new THREE.Group().add(deck, light);
  board.position.y = 0.2;
  return board;
}

function createWake() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vSpot; void main() { vSpot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vSpot; void main() { float side = abs(vSpot.x - 0.5) * 2.0; float power = pow(vSpot.y, 1.6) * (smoothstep(1.0, 0.0, side) * 0.35 + smoothstep(0.14, 0.0, abs(side - 0.75)) * 0.5); gl_FragColor = vec4(vec3(0.15, 0.75, 1.0) * power, 1.0); }",
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 5).rotateX(-Math.PI / 2).translate(0, 0, 2.5), material);
  wake.position.set(0, 0.12, 0.9);
  return wake;
}

// --- The whole world --------------------------------------------------------------

export function createRingWorld() {
  const sky = createSky(/* glsl */ `
    float up = clamp(way.y, 0.0, 1.0);
    color = mix(tint(0.13, 0.29, 0.38), tint(0.02, 0.05, 0.1), smoothstep(-0.02, 0.4, way.y));
    color += tint(0.25, 0.42, 0.55) * cloudy(way.xy * 3.0 + way.z) * 0.09 * up;
    color += vec3(starField(way, 46.0, 0.9) * 0.8 + starField(way, 95.0, 0.86) * 0.35);
  `);
  const base = createWorldBase({ fogColor: "#21495f", fogAmount: 0.0046, sky, shardColor: "#27d3ff" });
  const { scene, rig, hero } = base;
  sky.add(createPlanet());

  scene.add(new THREE.HemisphereLight("#9cc9e6", "#16303f", 1.25));
  addLight(rig, { color: "#ffe6d2", power: 2.5, from: [-13, 17, -26], castsShadow: true });
  addLight(rig, { color: "#b5dcf2", power: 1.6, from: [4, 9, 14] });
  const sunrise = addLight(rig, { color: "#ff9a4a", power: 0, from: [2, 5, 16] });

  const field = new THREE.Mesh(new THREE.PlaneGeometry(1500, 900, 1, 90).rotateX(-Math.PI / 2), materials.field);
  field.frustumCulled = false;
  scene.add(field);
  const movePieces = createConveyor(scene, [0, 1, 2, 3].map(createPiece), PIECE_LENGTH);

  const showSpans = createViews(scene, () => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(PATH_WIDTH, 1.3, 1, 1, 1, 70).translate(0, -0.65, -0.5), materials.path);
    slab.receiveShadow = true;
    slab.frustumCulled = false;
    return slab;
  }, (slab, span) => {
    slab.position.z = -span.start;
    slab.scale.z = Math.min(span.end, field.userData.farEnd) - span.start;
  });
  const showHazards = createViews(scene, (model) => hazardModels[model](), placeHazard);

  const figure = createFigure({ suit: "#1d2732", plate: "#eef2f4", trim: "#58e6ff", visor: "#ffb070", scarf: "#ff6a2b" });
  figure.root.scale.setScalar(1.12);
  figure.root.position.y = 0.25;
  const board = createBoard(), wake = createWake();
  const rider = new THREE.Group().add(figure.root, board, wake);
  hero.add(rider);

  function moveRider(run, seconds) {
    const pose = run.isFalling ? "fall" : run.slideLeft > 0 ? "surfTuck" : run.isGrounded ? "surf" : "surfAir";
    poseFigure(figure, poses[pose](run), seconds, 14);
    waveScarf(figure, run);
    const lean = 1 - Math.exp(-12 * seconds);
    const nose = run.isGrounded ? (run.height > 0 ? 0.3 : 0) : run.climbSpeed * 0.018;
    rider.rotation.z += (-run.acrossSpeed * 0.026 - rider.rotation.z) * lean;
    rider.rotation.y += (-run.acrossSpeed * 0.022 - rider.rotation.y) * lean;
    rider.rotation.x += (nose - rider.rotation.x) * lean;
    rider.position.y = Math.sin(run.seconds * 4) * 0.03;
    wake.visible = run.isGrounded;
  }

  const heat = { shown: 0 };
  function moveSunrise(run, seconds) {
    const wanted = run.endReason === "caught" ? 9 : run.danger;
    heat.shown += (wanted - heat.shown) * (1 - Math.exp(-(wanted > 1 ? 0.7 : 2.5) * seconds));
    sunEdge.value = -run.distance + 5.2 - heat.shown * 11;
    sunrise.intensity = Math.min(heat.shown, 1.6) * 3.4;
  }

  return {
    ...base,
    exposure: 1.05, glow: 0.42,
    update(run, seconds) {
      base.moveRig(run, seconds);
      field.position.set(0, -1.5, -run.distance - 420);
      field.userData.farEnd = run.distance + 300;
      movePieces(run.distance);
      showSpans(run.spans);
      showHazards(run.hazards, modelOf, run);
      moveRider(run, seconds);
      moveSunrise(run, seconds);
    },
    react(event, run) {
      if (event.type === "shard") base.sparks.burst(trackPoint(run, 1, 1), "#8ff3ff", 5, 5);
      if (event.type === "hit") base.sparks.burst(trackPoint(run, 1, 1), "#ffb36b", 30, 9);
      if (event.type === "land") base.sparks.burst(trackPoint(run, 0.1), "#d9f4ff", 9, 4);
    },
  };
}
