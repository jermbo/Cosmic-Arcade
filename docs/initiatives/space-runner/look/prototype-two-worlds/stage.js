// The camera, the glow and the picture size.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { HALL_HEIGHT } from "./run-rules.js";

const SHARPEST = 1.75, SOFTEST = 0.9;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 6000);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const picture = new RenderPass(new THREE.Scene(), camera);
  const glow = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.9);
  composer.addPass(picture);
  composer.addPass(glow);
  composer.addPass(new OutputPass());

  const stage = { renderer, camera, shake: 0, sharpness: Math.min(devicePixelRatio || 1, SHARPEST), slowFrames: 0, frames: 0, baseView: 62 };

  stage.fit = () => {
    renderer.setPixelRatio(stage.sharpness);
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(stage.sharpness);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    stage.baseView = camera.aspect < 1 ? 76 : 60;
  };

  stage.show = (world) => {
    picture.scene = world.scene;
    renderer.toneMappingExposure = world.exposure;
    glow.strength = world.glow;
    world.rig.add(camera);
  };

  stage.follow = (run, seconds) => {
    stage.shake *= Math.exp(-6 * seconds);
    const jolt = () => (Math.random() - 0.5) * stage.shake;
    const rise = Math.max(0, run.height);
    const isTall = camera.aspect < 1;
    camera.position.set(run.across * 0.62 + jolt(), -HALL_HEIGHT / 2 + (isTall ? 4.3 : 3.5) + rise * 0.45 + jolt(), isTall ? 7.4 : 6.6);
    camera.rotation.set(isTall ? -0.2 : -0.13, 0, -run.acrossSpeed * 0.0035);
    const wantedView = stage.baseView + (run.speed - 25) * 0.45;
    camera.fov += (wantedView - camera.fov) * (1 - Math.exp(-3 * seconds));
    camera.updateProjectionMatrix();
  };

  // A slow phone gets a softer picture instead of a stutter.
  stage.watchSpeed = (seconds) => {
    stage.frames += 1;
    if (seconds > 0.024) stage.slowFrames += 1;
    if (stage.frames < 60) return;
    if (stage.slowFrames > 35 && stage.sharpness > SOFTEST) {
      stage.sharpness = Math.max(SOFTEST, stage.sharpness * 0.82);
      stage.fit();
    }
    stage.frames = 0;
    stage.slowFrames = 0;
  };

  stage.draw = () => composer.render();
  stage.fit();
  return stage;
}
