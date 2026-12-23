// ASTEROID TEMPLE: a stolen relic, bridges over open space, gates that flip gravity, and a guardian made of stone.
import * as THREE from "three";
import { createFigure, poseFigure, poses, waveScarf } from "./figure.js";
import { chippedBox, createConveyor, createKit, createViews, placeHazard, placeOnTrack, roughStone } from "./building-kit.js";
import { createSky, surface } from "./materials.js";
import { HALL_HEIGHT } from "./run-rules.js";
import { addLight, createWorldBase, scatterStones, trackPoint } from "./world-base.js";

const PIECE_LENGTH = 96;
const ROW_DEPTH = 4;
const MOST_ROWS = 150;

const WEATHERED = /* glsl */ `
  float grain = cloudy(vPlace.xz * 1.7 + vPlace.y * 1.3);
  float stain = cloudy(vPlace.xz * 0.23 + vPlace.y * 0.31 + 7.0);
  diffuseColor.rgb *= 0.55 + grain * 0.6 + stain * 0.35;
  diffuseColor.rgb = mix(diffuseColor.rgb, tint(0.25, 0.42, 0.36), smoothstep(0.55, 0.8, stain) * 0.45);
`;
const RUNNING_LIGHT = /* glsl */ `
  totalEmissiveRadiance *= 0.45 + 1.3 * pow(0.5 + 0.5 * sin(vPlace.z * 0.22 + uTime * 5.0), 6.0);
`;

const materials = {
  stone: surface("temple-stone", { color: "#d3b48f", roughness: 0.88, flatShading: true }, { colorCode: WEATHERED }),
  stoneDark: surface("temple-stoneDark", { color: "#7d6c5c", roughness: 0.92, flatShading: true }, { colorCode: WEATHERED }),
  rock: surface("temple-rock", { color: "#6d7a74", roughness: 0.95, flatShading: true }, { colorCode: WEATHERED }),
  glowGlyph: surface("temple-glyph", { color: "#021", emissive: "#4dffc3", emissiveIntensity: 1.7 }, { glowCode: RUNNING_LIGHT }),
  glowGate: surface("temple-gate", { color: "#021", emissive: "#62ffd0", emissiveIntensity: 2.4 }),
  glowDanger: surface("temple-danger", { color: "#200", emissive: "#ff3418", emissiveIntensity: 2.7 }),
  blade: surface("temple-blade", { color: "#c9b06a", roughness: 0.3, metalness: 0.85, flatShading: true }),
};

// --- The bridge: rows of slabs -----------------------------------------------

function createBridge(scene) {
  const kit = createKit(materials);
  const slabs = [[-2.55, 2.42, 0], [0, 2.42, 0.02], [2.55, 2.42, -0.02]];
  for (const [x, width, lift] of slabs) {
    kit.add("stone", chippedBox(width, 0.7, 2.3, 0.07), { at: [x, -0.37 + lift, -1.17] });
    kit.add("stone", chippedBox(width, 0.7, 1.55, 0.07), { at: [x, -0.36 - lift, -3.18] });
  }
  for (const side of [-1, 1]) {
    kit.add("stoneDark", chippedBox(0.5, 1, 3.9, 0.1), { at: [side * 4.1, -0.22, -2] });
    kit.add("glowGlyph", new THREE.BoxGeometry(0.07, 0.03, 4), { at: [side * 1.27, 0.0, -2] });
    kit.add("glowGlyph", new THREE.BoxGeometry(0.06, 0.12, 2.2), { at: [side * 3.84, 0.12, -2] });
  }
  kit.add("stoneDark", chippedBox(6.4, 1.1, 1.5, 0.2), { at: [0, -1.2, -2] });
  kit.add("stoneDark", chippedBox(3.2, 1.2, 0.9, 0.2), { at: [0, -2.2, -2] });
  const layers = kit.build().children.map((mesh) => {
    const layer = new THREE.InstancedMesh(mesh.geometry, mesh.material, MOST_ROWS);
    layer.receiveShadow = true;
    layer.frustumCulled = false;
    scene.add(layer);
    return layer;
  });

  const stand = new THREE.Object3D();
  return function showBridge(run) {
    const farEnd = run.distance + 250;
    let count = 0;
    for (const span of run.spans) {
      const first = Math.max(0, Math.floor((run.distance - 24 - span.start) / ROW_DEPTH));
      for (let at = span.start + first * ROW_DEPTH; at < Math.min(span.end, farEnd) && count < MOST_ROWS; at += ROW_DEPTH) {
        placeOnTrack(stand, { side: span.side, distance: at });
        stand.scale.z = Math.min(1, (span.end - at) / ROW_DEPTH);
        stand.updateMatrix();
        for (const layer of layers) layer.setMatrixAt(count, stand.matrix);
        count += 1;
      }
    }
    for (const layer of layers) { layer.count = count; layer.instanceMatrix.needsUpdate = true; }
  };
}

// --- Things on the bridge ----------------------------------------------------------

const hazardModels = {
  low() {
    const kit = createKit(materials);
    kit.add("stone", new THREE.CylinderGeometry(0.44, 0.44, 2.45, 9), { at: [0, 0.42, -0.55], turn: [0, 0, Math.PI / 2] });
    for (const x of [-1.02, 1.02]) kit.add("stoneDark", new THREE.CylinderGeometry(0.54, 0.54, 0.28, 9), { at: [x, 0.46, -0.55], turn: [0, 0, Math.PI / 2] });
    kit.add("glowDanger", new THREE.TorusGeometry(0.46, 0.05, 5, 9), { at: [-0.35, 0.42, -0.55], turn: [0, Math.PI / 2, 0] });
    kit.add("glowDanger", new THREE.TorusGeometry(0.46, 0.05, 5, 9), { at: [0.35, 0.42, -0.55], turn: [0, Math.PI / 2, 0] });
    return kit.build();
  },
  high() {
    const kit = createKit(materials);
    kit.add("stone", chippedBox(2.5, 0.75, 1, 0.12), { at: [0, 2.75, -0.6] });
    const blade = new THREE.Shape().moveTo(-1.2, 0).lineTo(1.2, 0).lineTo(1.05, -0.62).quadraticCurveTo(0, -1.0, -1.05, -0.62).closePath();
    kit.add("blade", new THREE.ExtrudeGeometry(blade, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 1 }), { at: [0, 2.42, -0.65] });
    kit.add("glowDanger", chippedBox(2.3, 0.09, 0.1, 0.03), { at: [0, 2.42, -0.07] });
    for (const x of [-1.2, 1.2]) kit.add("stoneDark", chippedBox(0.17, 2.6, 0.4, 0.05), { at: [x, 1.25, -0.6] });
    return kit.build();
  },
  // A stern idol with one burning seam for eyes.
  block() {
    const kit = createKit(materials);
    kit.add("stoneDark", chippedBox(2.3, 0.6, 2.7, 0.12), { at: [0, 0.3, -1.6] });
    kit.add("stone", chippedBox(1.75, 2, 1.9, 0.25), { at: [0, 1.5, -1.65] });
    kit.add("stone", chippedBox(2.15, 0.6, 2.2, 0.18), { at: [0, 2.6, -1.6] });
    kit.add("stoneDark", chippedBox(1.0, 0.7, 1.5, 0.2), { at: [0, 3.15, -1.7] });
    for (const side of [-1, 1]) kit.add("stoneDark", new THREE.CylinderGeometry(0.04, 0.2, 0.95, 5), { at: [side * 0.92, 3.2, -1.2], turn: [0, 0, side * -0.32] });
    kit.add("stoneDark", chippedBox(0.34, 1.2, 0.4, 0.08), { at: [0, 1.65, -0.65] });
    for (const side of [-1, 1]) {
      kit.add("glowDanger", chippedBox(0.52, 0.12, 0.12, 0.03), { at: [side * 0.48, 2.12, -0.68], turn: [0, 0, side * 0.22] });
      kit.add("stoneDark", chippedBox(0.3, 1.5, 0.5, 0.08), { at: [side * 0.88, 1.35, -0.85] });
    }
    kit.add("glowDanger", chippedBox(0.75, 0.07, 0.1, 0.02), { at: [0, 0.95, -0.67] });
    return kit.build();
  },
};

function createGate() {
  const gate = createKit(materials)
    .add("stone", new THREE.TorusGeometry(5.3, 0.6, 6, 14), { at: [0, 3.4, 0] })
    .add("glowGate", new THREE.TorusGeometry(4.65, 0.1, 6, 40), { at: [0, 3.4, 0] })
    .add("glowGate", new THREE.TorusGeometry(5.3, 0.05, 6, 14), { at: [0, 3.4, 0.62] })
    .build();
  const veil = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), new THREE.MeshBasicMaterial({
    color: "#3dffc0", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  veil.position.y = 3.4;
  return gate.add(veil);
}

// --- Scenery beside the bridge --------------------------------------------------------

function createPiece(index) {
  let seed = index * 131 + 29;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const kit = createKit(materials);
  for (const back of [12, 60]) for (const side of [-1, 1]) addPillar(kit, side * 8, -back);
  addArch(kit, -12);
  for (const side of [-1, 1]) addSentinel(kit, side * 11.5, -36, side, side * (index % 2 ? 1 : -1) > 0);
  const piece = kit.build();
  piece.add(scatterStones(roughStone(4), materials.rock, {
    random, length: PIECE_LENGTH, count: 46, nearest: 17, farthest: 120, low: -26, high: HALL_HEIGHT + 26, smallest: 0.6, largest: 13 }));
  return piece;
}

function addPillar(kit, x, z) {
  kit.add("stone", chippedBox(1.9, 40, 1.9, 0.35), { at: [x, HALL_HEIGHT / 2, z] });
  for (const y of [-1.4, 4.4, HALL_HEIGHT - 4.4, HALL_HEIGHT + 1.4]) kit.add("stoneDark", chippedBox(2.5, 0.8, 2.5, 0.2), { at: [x, y, z] });
  const inner = x - Math.sign(x) * 0.97;
  for (const y of [1.6, HALL_HEIGHT / 2, HALL_HEIGHT - 1.6]) {
    kit.add("glowGlyph", new THREE.BoxGeometry(0.06, 2.2, 0.12), { at: [inner, y, z - 0.35] });
    kit.add("glowGlyph", new THREE.BoxGeometry(0.06, 1.3, 0.12), { at: [inner, y + 0.3, z + 0.35] });
    kit.add("glowGlyph", new THREE.BoxGeometry(0.06, 0.12, 0.8), { at: [inner, y - 0.6, z] });
  }
}

function addArch(kit, z) {
  for (const [y, turn] of [[HALL_HEIGHT + 3, 0], [-3, Math.PI]]) {
    kit.add("stone", chippedBox(17.6, 1.6, 2.2, 0.35), { at: [0, y, z], turn: [0, 0, turn] });
    kit.add("stoneDark", chippedBox(6, 1.1, 2.6, 0.3), { at: [0, y, z], turn: [0, 0, turn] });
  }
}

// Seated giants that watch the bridge.
function addSentinel(kit, x, z, side, isBroken) {
  const put = (material, width, height, depth, dx, y, dz = 0) =>
    kit.add(material, chippedBox(width, height, depth, 0.22), { at: [x - side * dx, y, z + dz], turn: [0, side * -0.28, 0] });
  put("stoneDark", 5, 14, 5.4, 0, -9.4);
  put("stone", 4.2, 2.2, 4.6, 0.2, -1.6);
  put("stone", 3.3, 4.8, 2.8, -0.3, 1.8);
  put("stoneDark", 4.7, 1.3, 3.1, -0.3, 4.2);
  for (const dz of [-1.5, 1.5]) put("stone", 3.2, 0.95, 0.95, 1.6, 0.4, dz);
  if (isBroken) return;
  put("stone", 1.9, 2.3, 2, -0.1, 6);
  put("stoneDark", 2.3, 0.7, 2.5, -0.1, 7.3);
  put("glowGlyph", 0.12, 0.16, 1.3, 0.92, 6.25);
}

// --- The guardian: two stone hands that reach in from behind you ------------------------

function createGuardian(rig) {
  const hands = [-1, 1].map((side) => {
    const kit = createKit(materials);
    kit.add("stoneDark", chippedBox(1.25, 1.35, 7, 0.25), { at: [0, 1.6, 4.4], turn: [0.24, 0, 0] });
    kit.add("glowDanger", chippedBox(0.12, 0.1, 6, 0.03), { at: [side * -0.4, 2.35, 4.4], turn: [0.24, 0, 0] });
    kit.add("stone", chippedBox(1.9, 0.75, 1.9, 0.2), { at: [0, 0.75, 0.4], turn: [0.12, 0, 0] });
    kit.add("glowDanger", chippedBox(1.2, 0.08, 0.12, 0.02), { at: [0, 1.16, 0.2] });
    for (const x of [-0.68, 0, 0.68]) {
      kit.add("stoneDark", chippedBox(0.5, 0.5, 1.3, 0.12), { at: [x * 1.1, 0.72, -1], turn: [-0.2, 0, 0] });
      kit.add("stone", new THREE.CylinderGeometry(0.05, 0.27, 1.15, 5), { at: [x * 1.2, 0.35, -1.85], turn: [-2.1, 0, 0] });
    }
    const hand = kit.build();
    rig.add(hand);
    return { hand, side };
  });
  const glare = new THREE.PointLight("#ff3b1c", 0, 26, 1.4);
  glare.position.set(0, -HALL_HEIGHT / 2 + 3.4, 5);
  rig.add(glare);

  let near = 0;
  return function moveGuardian(run, seconds) {
    const wanted = run.endReason === "caught" ? 1.25 : run.danger;
    near += (wanted - near) * (1 - Math.exp(-3.4 * seconds));
    for (const { hand, side } of hands) {
      const reach = Math.max(0, Math.sin(run.seconds * 7 + side * 1.57));
      const grip = Math.max(0, near - 0.75) * 3.4;
      hand.visible = near > 0.06;
      hand.position.set(side * (3.7 - grip), -HALL_HEIGHT / 2 + reach * 1.1, 10.5 - near * 10.6 - reach * 0.9);
      hand.rotation.set(reach * 0.22, side * 0.14, 0);
    }
    glare.intensity = near * 15 * (0.8 + Math.sin(run.seconds * 13) * 0.2);
  };
}

function addRelic(figure) {
  const relic = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: "#123", emissive: "#ffc04d", emissiveIntensity: 3, flatShading: true }));
  relic.position.set(0, 0.38, 0.33);
  figure.joints.spine.add(relic);
}

// --- The whole world ------------------------------------------------------------------------

export function createTempleWorld() {
  const sky = createSky(/* glsl */ `
    float away = abs(way.y);
    color = mix(tint(0.42, 0.66, 0.62), tint(0.05, 0.15, 0.18), smoothstep(0.0, 0.62, away));
    float dust = cloudy(vec2(atan(way.x, -way.z) * 2.6, way.y * 4.0) + cloudy(way.xy * 4.0));
    color = mix(color, tint(0.9, 0.74, 0.52), smoothstep(0.45, 0.85, dust) * 0.5 * (1.0 - away));
    vec3 star = normalize(vec3(0.28, 0.2, -1.0));
    float close = max(dot(way, star), 0.0);
    color += tint(1.0, 0.86, 0.62) * (pow(close, 900.0) * 5.0 + pow(close, 40.0) * 0.5);
    color += vec3(starField(way, 60.0, 0.88)) * smoothstep(0.35, 0.8, away) * 0.6;
  `);
  const base = createWorldBase({ fogColor: "#5d918a", fogAmount: 0.0078, sky, shardColor: "#ff9d14" });
  const { scene, rig, hero } = base;

  scene.add(new THREE.HemisphereLight("#b4ded4", "#5a6b5c", 1.35));
  addLight(rig, { color: "#ffe0b0", power: 2.9, from: [11, 20, -16], castsShadow: true });
  addLight(rig, { color: "#bfe6dc", power: 1.1, from: [-5, 8, 14] });

  const showBridge = createBridge(scene);
  const movePieces = createConveyor(scene, [0, 1, 2].map(createPiece), PIECE_LENGTH);
  const showHazards = createViews(scene, (kind) => hazardModels[kind](), placeHazard);
  const showGates = createViews(scene, createGate, placeOnTrack);
  const moveGuardian = createGuardian(rig);

  const figure = createFigure({ suit: "#26303a", plate: "#f3efe6", trim: "#ffb03a", visor: "#7de8cf", scarf: "#b8321e" });
  figure.root.scale.setScalar(1.16);
  addRelic(figure);
  hero.add(figure.root);
  let phase = 0;

  function moveRunner(run, seconds) {
    phase += run.speed * seconds * 0.42;
    const pose = run.isFalling ? "fall" : run.slideLeft > 0 ? "slide" : run.isGrounded ? "run" : "leap";
    poseFigure(figure, poses[pose]({ phase, seconds: run.seconds, acrossSpeed: run.acrossSpeed }), seconds, pose === "run" ? 30 : 17);
    waveScarf(figure, run);
  }

  return {
    ...base,
    exposure: 0.95, glow: 0.4,
    update(run, seconds) {
      base.moveRig(run, seconds);
      showBridge(run);
      movePieces(run.distance);
      showHazards(run.hazards, (hazard) => hazard.kind, run);
      showGates(run.gates);
      moveRunner(run, seconds);
      moveGuardian(run, seconds);
    },
    react(event, run) {
      if (event.type === "shard") base.sparks.burst(trackPoint(run, 1, 1), "#ffd27a", 5, 5);
      if (event.type === "hit") base.sparks.burst(trackPoint(run, 1, 1), "#ff8a5c", 30, 9);
      if (event.type === "flip") base.sparks.burst(trackPoint(run, 1.5, 3), "#6fffd2", 40, 11);
      if (event.type === "land") base.sparks.burst(trackPoint(run, 0.1), "#e8d2ac", 6, 3);
    },
  };
}
