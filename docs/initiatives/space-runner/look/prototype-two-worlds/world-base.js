// What both worlds have: a rig that carries the hero, camera and lights along the track, shards, and sparks.
import * as THREE from "three";
import { HALL_HEIGHT, LANE_WIDTH } from "./run-rules.js";
import { placeOnTrack } from "./building-kit.js";
import { shared } from "./materials.js";

const MOST_SHARDS = 90, MOST_SPARKS = 90;

export function createWorldBase({ fogColor, fogAmount, sky, shardColor }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(fogColor, fogAmount);
  scene.background = new THREE.Color(fogColor);

  // The rig turns around the middle of the hall, so half a turn moves the hero from floor to ceiling.
  const rig = new THREE.Group();
  const hero = new THREE.Group();
  hero.position.y = -HALL_HEIGHT / 2;
  rig.add(hero);
  scene.add(rig, sky);

  const shards = createShards(scene, shardColor);
  const sparks = createSparks(scene);
  const bend = { across: 0 };

  function moveRig(run, seconds) {
    const share = run.flipShare;
    const eased = share * share * (3 - 2 * share);
    rig.position.set(0, HALL_HEIGHT / 2, -run.distance);
    rig.rotation.z = Math.PI * (run.flips - 1 + eased);
    sky.position.copy(rig.position);
    hero.position.x = run.across;
    hero.position.y = -HALL_HEIGHT / 2 + run.height;
    shared.uTime.value = run.seconds;
    bend.across = Math.sin(run.distance * 0.0042) * 0.00034 + Math.sin(run.distance * 0.0017 + 1) * 0.0002;
    const upright = Math.cos(rig.rotation.z);
    shared.uBend.value.set(bend.across * upright, -0.00012);
    shards.show(run);
    sparks.move(seconds);
  }

  return { scene, rig, hero, sparks, moveRig, fogColor };
}

export function addLight(rig, { color, power, from, castsShadow = false }) {
  const light = new THREE.DirectionalLight(color, power);
  light.position.set(from[0], from[1] - HALL_HEIGHT / 2, from[2]);
  light.target.position.set(0, -HALL_HEIGHT / 2, -6);
  rig.add(light, light.target);
  if (!castsShadow) return light;
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -16, right: 16, top: 30, bottom: -14, near: 1, far: 90 });
  light.shadow.bias = -0.0008;
  light.shadow.normalBias = 0.04;
  return light;
}

function createShards(scene, color) {
  const material = new THREE.MeshStandardMaterial({ color: "#111", emissive: color, emissiveIntensity: 1.25, roughness: 0.2, flatShading: true });
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.27).scale(0.62, 1.25, 0.62), material, MOST_SHARDS);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const stand = new THREE.Object3D();
  function show(run) {
    const visible = run.pickups.filter((pickup) => !pickup.isTaken).slice(0, MOST_SHARDS);
    visible.forEach((pickup, index) => {
      placeOnTrack(stand, pickup);
      stand.rotation.y = run.seconds * 3 + pickup.distance * 0.3;
      stand.updateMatrix();
      mesh.setMatrixAt(index, stand.matrix);
    });
    mesh.count = visible.length;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { show };
}

function createSparks(scene) {
  const material = new THREE.MeshBasicMaterial({ toneMapped: false });
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09), material, MOST_SPARKS);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const stand = new THREE.Object3D();
  let live = [];
  return {
    burst(place, color, count, force) {
      const tone = new THREE.Color(color).multiplyScalar(2);
      for (let index = 0; index < count; index++) {
        const speed = new THREE.Vector3().randomDirection().multiplyScalar(force * (0.4 + Math.random()));
        live.push({ place: place.clone(), speed, tone, life: 0.5 + Math.random() * 0.3, age: 0 });
      }
      live = live.slice(-MOST_SPARKS);
    },
    move(seconds) {
      live = live.filter((spark) => (spark.age += seconds) < spark.life);
      live.forEach((spark, index) => {
        spark.place.addScaledVector(spark.speed, seconds);
        stand.position.copy(spark.place);
        stand.scale.setScalar(1 - spark.age / spark.life);
        stand.updateMatrix();
        mesh.setMatrixAt(index, stand.matrix);
        mesh.setColorAt(index, spark.tone);
      });
      mesh.count = live.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

// Where something on the track is in the world, for sparks.
export function trackPoint(run, height = 1, ahead = 0) {
  const stand = new THREE.Object3D();
  placeOnTrack(stand, { side: run.side, lane: run.across / LANE_WIDTH, height: run.height + height, distance: run.distance + ahead });
  return stand.position;
}

// Rocks scattered around the track, never on it.
export function scatterStones(geometry, material, { count, length, nearest, farthest, low, high, smallest, largest, random }) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const stand = new THREE.Object3D();
  for (let index = 0; index < count; index++) {
    const far = random() ** 1.7;
    const across = nearest + (farthest - nearest) * far;
    stand.position.set(across * (random() < 0.5 ? -1 : 1), low + (high - low) * random(), -random() * length);
    stand.rotation.set(random() * 6, random() * 6, random() * 6);
    const size = smallest + (largest - smallest) * random() ** 2 * (0.25 + far);
    stand.scale.set(size * (0.8 + random() * 0.7), size * (0.6 + random() * 0.5), size);
    stand.updateMatrix();
    mesh.setMatrixAt(index, stand.matrix);
  }
  mesh.frustumCulled = false;
  return mesh;
}
