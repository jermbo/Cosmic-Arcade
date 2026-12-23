// The hero: a jointed figure in a space suit, posed by angles. Faces away from the camera (-z).
import * as THREE from "three";

const THIGH = 0.46, SHIN = 0.47, SOLE = 0.09;

export function createFigure({ suit, plate, trim, visor, scarf }) {
  const paint = {
    suit: new THREE.MeshStandardMaterial({ color: suit, roughness: 0.62, metalness: 0.15 }),
    plate: new THREE.MeshStandardMaterial({ color: plate, roughness: 0.42, metalness: 0.04 }),
    trim: new THREE.MeshStandardMaterial({ color: "#000", emissive: trim, emissiveIntensity: 2.2 }),
    scarf: new THREE.MeshStandardMaterial({ color: scarf, roughness: 0.8, side: THREE.DoubleSide }),
    visor: new THREE.MeshStandardMaterial({ color: visor, roughness: 0.08, metalness: 0.9 }),
  };
  const shape = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, paint[material]);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    return mesh;
  };
  const joint = (parent, x, y, z) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  const limb = (parent, length, top, bottom, material) => {
    parent.add(shape(new THREE.SphereGeometry(top * 1.06, 14, 10), material));
    parent.add(shape(new THREE.CylinderGeometry(top, bottom, length, 14), material, 0, -length / 2));
  };

  const root = new THREE.Group();
  const body = joint(root, 0, 0, 0);
  const hips = joint(body, 0, 0.95, 0);
  const pelvis = shape(new THREE.SphereGeometry(0.17, 16, 12), "suit");
  pelvis.scale.set(1.05, 0.8, 0.8);
  hips.add(pelvis);
  const spine = joint(hips, 0, 0.06, 0);
  buildTorso(spine, shape);
  const head = joint(spine, 0, 0.62, 0);
  buildHead(head, shape);

  const joints = { body, hips, spine, head };
  const scarfLinks = buildScarf(spine, shape, joint);
  for (const [name, side] of [["Left", -1], ["Right", 1]]) {
    const hip = joint(hips, side * 0.105, -0.03, 0);
    limb(hip, THIGH, 0.118, 0.086, "suit");
    hip.add(shape(new THREE.BoxGeometry(0.02, 0.26, 0.05), "trim", side * 0.106, -0.22, 0));
    const knee = joint(hip, 0, -THIGH, 0);
    limb(knee, SHIN, 0.088, 0.066, "plate");
    const boot = shape(new THREE.CapsuleGeometry(0.068, 0.17, 4, 10), "plate", 0, -SHIN, -0.06);
    boot.rotation.x = Math.PI / 2;
    knee.add(boot, shape(new THREE.BoxGeometry(0.09, 0.012, 0.22), "trim", 0, -SHIN - 0.066, -0.05));

    const shoulder = joint(spine, side * 0.255, 0.44, 0);
    const pad = shape(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), "plate", side * 0.01, 0, 0);
    pad.rotation.z = side * -0.5;
    shoulder.add(pad);
    limb(shoulder, 0.29, 0.078, 0.062, "suit");
    const elbow = joint(shoulder, 0, -0.29, 0);
    limb(elbow, 0.26, 0.066, 0.05, "plate");
    elbow.add(shape(new THREE.SphereGeometry(0.058, 10, 8), "suit", 0, -0.29, 0));
    Object.assign(joints, { [`hip${name}`]: hip, [`knee${name}`]: knee, [`shoulder${name}`]: shoulder, [`elbow${name}`]: elbow });
  }
  return { root, joints, scarfLinks, angles: {}, lift: 0.95 };
}

function buildTorso(spine, shape) {
  const waist = shape(new THREE.CylinderGeometry(0.165, 0.165, 0.24, 18), "suit", 0, 0.1);
  const chest = shape(new THREE.CylinderGeometry(0.235, 0.175, 0.34, 18), "plate", 0, 0.33);
  const collar = shape(new THREE.SphereGeometry(0.235, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), "plate", 0, 0.5);
  collar.scale.y = 0.35;
  for (const part of [waist, chest, collar]) part.scale.z = 0.68;
  const pack = shape(new THREE.BoxGeometry(0.24, 0.32, 0.11), "suit", 0, 0.36, 0.19);
  const packLight = shape(new THREE.BoxGeometry(0.035, 0.24, 0.02), "trim", 0, 0.36, 0.25);
  spine.add(waist, chest, collar, pack, packLight);
}

// Two tails of cloth, each a chain of short links.
function buildScarf(spine, shape, joint) {
  const wrap = shape(new THREE.TorusGeometry(0.105, 0.045, 8, 20), "scarf", 0, 0.57);
  wrap.rotation.x = Math.PI / 2;
  spine.add(wrap);
  return [-1, 1].map((side) => {
    let parent = joint(spine, side * 0.06, 0.58, 0.1);
    return Array.from({ length: 6 }, (_, index) => {
      const link = joint(parent, 0, 0, index ? 0.15 : 0);
      link.add(shape(new THREE.BoxGeometry(0.12 - index * 0.01, 0.012, 0.16), "scarf", 0, 0, 0.075));
      parent = link;
      return link;
    });
  });
}

// The scarf streams behind the hero. It undoes the lean and turn of the body, so it always points back.
export function waveScarf(figure, run) {
  const { body, spine } = figure.joints;
  figure.scarfLinks.forEach((links, tail) => {
    links[0].rotation.set(-(body.rotation.x + spine.rotation.x) + 0.12, -(body.rotation.y + spine.rotation.y) + (tail - 0.5) * 0.25, 0, "YXZ");
    links.slice(1).forEach((link, index) => {
      const wave = run.seconds * 13 - index * 0.95 + tail * 1.7;
      link.rotation.set(Math.sin(wave) * 0.24 + (run.isGrounded ? 0.02 : 0.08), Math.cos(wave * 0.7) * 0.12 + run.acrossSpeed * 0.01, 0);
    });
  });
}

function buildHead(head, shape) {
  const neck = shape(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 12), "suit", 0, -0.02);
  const helmet = shape(new THREE.SphereGeometry(0.155, 24, 18), "plate", 0, 0.14);
  helmet.scale.set(0.92, 1.08, 1.05);
  const visor = shape(new THREE.SphereGeometry(0.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), "visor", 0, 0.14, -0.03);
  visor.rotation.x = -Math.PI * 0.46;
  const band = shape(new THREE.TorusGeometry(0.15, 0.011, 6, 28), "trim", 0, 0.14, 0.02);
  band.rotation.y = Math.PI / 2;
  band.scale.set(1.08, 1.12, 1);
  head.add(neck, helmet, visor, band);
}

// --- Poses. Each gives angles for the joints: [x, y, z], or one number for x. ---

const swing = (phase) => Math.max(0, Math.cos(phase));

export const poses = {
  run({ phase, acrossSpeed }) {
    return {
      body: [-0.06, 0, -acrossSpeed * 0.012], spine: [-0.2, Math.sin(phase) * 0.2, 0], head: 0.16,
      hipLeft: Math.sin(phase) * 0.92 + 0.22, kneeLeft: -(0.22 + swing(phase) * 1.5),
      hipRight: -Math.sin(phase) * 0.92 + 0.22, kneeRight: -(0.22 + swing(phase + Math.PI) * 1.5),
      shoulderLeft: [-Math.sin(phase) * 0.95, 0, -0.14], elbowLeft: 1.45,
      shoulderRight: [Math.sin(phase) * 0.95, 0, 0.14], elbowRight: 1.45,
    };
  },
  leap() {
    return {
      body: -0.1, spine: -0.18, head: 0.1, lift: 0.95,
      hipLeft: 1.35, kneeLeft: -1.5, hipRight: -0.35, kneeRight: -0.8,
      shoulderLeft: [-0.7, 0, -0.75], elbowLeft: 0.7, shoulderRight: [1.3, 0, 0.6], elbowRight: 0.8,
    };
  },
  slide() {
    return {
      body: [1.12, 0, 0.12], spine: -0.35, head: -0.6, lift: 0.3,
      hipLeft: 0.42, kneeLeft: -0.12, hipRight: 1.0, kneeRight: -1.45,
      shoulderLeft: [-0.7, 0, -0.7], elbowLeft: 0.3, shoulderRight: [0.8, 0, 0.5], elbowRight: 0.9,
    };
  },
  surf({ seconds, acrossSpeed }) {
    const sway = Math.sin(seconds * 2.1) * 0.05;
    return {
      body: [0, -1.15, 0], spine: [-0.42, 0.45, sway - acrossSpeed * 0.018], head: [0.2, 0.62, 0],
      hipLeft: [0.72, 0, -0.5], kneeLeft: -1.0, hipRight: [0.72, 0, 0.5], kneeRight: -1.0,
      shoulderLeft: [0.15, 0, -1.15 + sway * 2], elbowLeft: 0.5, shoulderRight: [0.15, 0, 1.1 + sway * 2], elbowRight: 0.55,
    };
  },
  surfTuck() {
    return {
      body: [0, -1.15, 0], spine: [-1.05, 0.4, 0], head: [0.7, 0.5, 0],
      hipLeft: [1.75, 0, -0.45], kneeLeft: -2.35, hipRight: [1.75, 0, 0.45], kneeRight: -2.35,
      shoulderLeft: [0.9, 0, -0.6], elbowLeft: 0.9, shoulderRight: [-0.5, 0, 0.6], elbowRight: 0.3,
    };
  },
  surfAir() {
    return {
      body: [0.1, -1.15, 0], spine: [-0.6, 0.4, 0], head: [0.3, 0.6, 0],
      hipLeft: [1.25, 0, -0.45], kneeLeft: -1.75, hipRight: [1.25, 0, 0.45], kneeRight: -1.75,
      shoulderLeft: [0.3, 0, -1.9], elbowLeft: 0.3, shoulderRight: [0.9, 0, 0.3], elbowRight: 0.5,
    };
  },
  fall({ seconds }) {
    return {
      body: [-0.8, 0, seconds * 2], spine: 0.3, head: 0.3, lift: 0.95,
      hipLeft: 0.8, kneeLeft: -0.9, hipRight: -0.4, kneeRight: -0.6,
      shoulderLeft: [1.5, 0, -1.4], elbowLeft: 0.4, shoulderRight: [1.0, 0, 1.5], elbowRight: 0.4,
    };
  },
};

export function poseFigure(figure, pose, seconds, quickness = 16) {
  const blend = 1 - Math.exp(-quickness * seconds);
  const { lift = standingLift(pose), ...angles } = pose;
  figure.lift += (lift - figure.lift) * blend;
  figure.joints.hips.position.y = figure.lift;
  for (const [name, wanted] of Object.entries(angles)) {
    const goal = Array.isArray(wanted) ? wanted : [wanted, 0, 0];
    const now = (figure.angles[name] ??= [0, 0, 0]);
    goal.forEach((angle, axis) => { now[axis] += (angle - now[axis]) * blend; });
    figure.joints[name].rotation.set(...now);
  }
}

// How high the hips must be for the lower foot to touch the ground.
function standingLift(pose) {
  const reach = (hip, knee) => {
    const [forward, , spread] = Array.isArray(hip) ? hip : [hip, 0, 0];
    return (THIGH * Math.cos(forward) + SHIN * Math.cos(forward + knee)) * Math.cos(spread) + SOLE;
  };
  return Math.max(reach(pose.hipLeft, pose.kneeLeft), reach(pose.hipRight, pose.kneeRight));
}
