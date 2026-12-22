// Small tools for building scenery out of simple shapes, with few draw calls.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HALL_HEIGHT, LANE_WIDTH } from "./run-rules.js";

// Collects shapes, then welds all the shapes of one material into one mesh.
export function createKit(materials) {
  const shapes = {};
  const kit = {
    add(materialName, geometry, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] } = {}) {
      const shape = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      shape.deleteAttribute("uv");
      shape.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
      (shapes[materialName] ??= []).push(shape);
      return kit;
    },
    build() {
      const group = new THREE.Group();
      for (const [materialName, list] of Object.entries(shapes)) {
        const mesh = new THREE.Mesh(mergeGeometries(list), materials[materialName]);
        mesh.castShadow = !materialName.startsWith("glow");
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        group.add(mesh);
      }
      return group;
    },
  };
  return kit;
}

// A box with cut corners: it catches the light much better than a plain box.
export function chippedBox(width, height, depth, cut = 0.12) {
  const outline = new THREE.Shape();
  const x = width / 2 - cut, y = height / 2 - cut;
  outline.moveTo(-x, -y - cut).lineTo(x, -y - cut).lineTo(x + cut, -y).lineTo(x + cut, y)
    .lineTo(x, y + cut).lineTo(-x, y + cut).lineTo(-x - cut, y).lineTo(-x - cut, -y).closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: depth - cut * 2, bevelEnabled: true, bevelThickness: cut, bevelSize: 0, bevelSegments: 1 });
  return geometry.translate(0, 0, -(depth - cut * 2) / 2);
}

// A rough stone or lump of ice.
export function roughStone(seed, detail = 1) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const points = geometry.attributes.position;
  const point = new THREE.Vector3();
  for (let index = 0; index < points.count; index++) {
    point.fromBufferAttribute(points, index);
    const lump = Math.sin(point.x * 3.1 + seed) * Math.cos(point.y * 2.7 + seed * 2) * Math.sin(point.z * 3.7 - seed);
    point.multiplyScalar(0.85 + lump * 0.4);
    points.setXYZ(index, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Side 0 is the floor path. Side 1 is the ceiling path, upside down.
export function placeOnTrack(object, { side = 0, lane = 0, height = 0, distance }) {
  const across = lane * LANE_WIDTH;
  object.position.set(side ? -across : across, side ? HALL_HEIGHT - height : height, -distance);
  object.rotation.z = side ? Math.PI : 0;
}

// Beams swing up once the hero is under them, so they never block the camera.
export function placeHazard(view, hazard, run) {
  const passed = Math.max(0, run.distance - hazard.start - 0.4);
  const height = hazard.kind === "high" && hazard.side === run.side ? passed * 1.5 : 0;
  placeOnTrack(view, { side: hazard.side, lane: hazard.lane, height, distance: hazard.start });
}

// Shows one 3D object for each item of a list, and reuses the objects that scroll out of sight.
export function createViews(parent, makeView, place) {
  const shown = new Map();
  const spare = {};
  return function showItems(items, kindOf = () => "only", run) {
    const wanted = new Set(items.map((item) => item.id));
    for (const [id, { view, kind }] of shown) {
      if (wanted.has(id)) continue;
      view.visible = false;
      (spare[kind] ??= []).push(view);
      shown.delete(id);
    }
    for (const item of items) {
      if (!shown.has(item.id)) shown.set(item.id, takeView(item, kindOf(item)));
      place(shown.get(item.id).view, item, run);
    }
  };

  function takeView(item, kind) {
    const view = spare[kind]?.pop() ?? parent.add(makeView(kind)).children.at(-1);
    view.visible = true;
    return { view, kind };
  }
}

// Long pieces of scenery that leapfrog forward as the hero runs.
export function createConveyor(parent, pieces, pieceLength) {
  for (const piece of pieces) parent.add(piece);
  return function moveConveyor(distance) {
    const first = Math.floor((distance - 25) / pieceLength);
    pieces.forEach((piece, index) => {
      const turns = Math.ceil((first - index) / pieces.length);
      piece.position.z = -(index + turns * pieces.length) * pieceLength;
    });
  };
}
