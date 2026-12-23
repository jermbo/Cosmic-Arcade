// Joins the rules, the worlds and the buttons.
import { steerByItself } from "./autopilot.js";
import { createRingWorld } from "./ring-world.js";
import { act, createRun, stepRun } from "./run-rules.js";
import { createSound } from "./sound.js";
import { createStage } from "./stage.js";
import { createTempleWorld } from "./temple-world.js";

const STEP = 1 / 120;
const SWIPE_DISTANCE = 24;
const WORLDS = {
  ring: {
    create: createRingWorld, name: "Ring rider", threat: "Sunrise",
    about: "Surf the ice rings of a giant planet. The sunrise is right behind you.",
    caught: "The sunrise caught you", fell: "You fell through the ring",
  },
  temple: {
    create: createTempleWorld, name: "Asteroid temple", threat: "Guardian",
    about: "You stole the relic. Run, before its guardian gets its hands on you.",
    caught: "The guardian caught you", fell: "You fell into the dark",
  },
};

const element = (id) => document.getElementById(id);
const stage = createStage(element("view"));
const sound = createSound();
const built = {};
const best = { ring: 0, temple: 0 };

let worldId = "ring";
let world, run;
let screen = "menu"; // menu, running, paused or over
let leftoverSeconds = 0, lastFrameTime = 0, frameRequest = 0;

// --- Screens -----------------------------------------------------------------

function showScreen(next) {
  screen = next;
  document.body.dataset.screen = next;
  sound.setChord(next === "running");
}

function chooseWorld(id) {
  worldId = id;
  world = built[id] ??= WORLDS[id].create();
  stage.show(world);
  sound.setWorld(id);
  document.body.dataset.world = id;
  element("about").textContent = WORLDS[id].about;
  element("threat").textContent = WORLDS[id].threat;
  for (const button of document.querySelectorAll("[data-pick]")) button.setAttribute("aria-pressed", String(button.dataset.pick === id));
  openMenu();
}

function newRun() {
  run = createRun(worldId, Math.floor(Math.random() * 1e9));
  leftoverSeconds = 0;
}

function openMenu() {
  newRun();
  element("headline").textContent = WORLDS[worldId].name;
  element("go").textContent = "Run";
  showScreen("menu");
}

function startRunning() {
  sound.wake();
  if (screen !== "paused") newRun();
  showScreen("running");
  wakeLoop();
}

function pause() {
  if (screen !== "running") return;
  element("headline").textContent = "Paused";
  element("about").textContent = "Take a breath. Your run is waiting.";
  element("go").textContent = "Keep going";
  showScreen("paused");
}

function finishRun() {
  const meters = Math.floor(run.distance);
  const isBest = meters > best[worldId];
  best[worldId] = Math.max(best[worldId], meters);
  showScreen("ending");
  setTimeout(() => {
    if (screen !== "ending") return;
    element("headline").textContent = WORLDS[worldId][run.endReason];
    element("about").textContent = `${meters} m and ${run.shards} shards. ${isBest ? "That's your best run." : `Your best is ${best[worldId]} m.`}`;
    element("go").textContent = "Run again";
    showScreen("over");
  }, 1000);
}

// --- Time -----------------------------------------------------------------------

function advance(seconds) {
  const isPlayedByItself = screen === "menu";
  leftoverSeconds += seconds;
  while (leftoverSeconds >= STEP) {
    leftoverSeconds -= STEP;
    if (isPlayedByItself) steerByItself(run);
    stepRun(run, STEP);
  }
  for (const event of run.events.splice(0)) react(event, isPlayedByItself);
  world.update(run, seconds);
  stage.follow(run, seconds);
}

function react(event, isPlayedByItself) {
  world.react(event, run);
  if (event.type === "hit") stage.shake = 0.7;
  if (event.type === "over" && isPlayedByItself) newRun();
  if (isPlayedByItself) return;
  sound.play(event.type);
  if (event.type === "over") finishRun();
}

function showNumbers() {
  setText("distance", `${Math.floor(run.distance)} m`);
  setText("shards", String(run.shards));
  element("closeness").style.transform = `scaleX(${Math.min(1, run.danger).toFixed(3)})`;
}

function setText(id, text) {
  if (element(id).textContent !== text) element(id).textContent = text;
}

function frame(now) {
  frameRequest = 0;
  const realSeconds = (now - lastFrameTime) / 1000;
  const seconds = Math.min(0.05, realSeconds);
  lastFrameTime = now;
  if (screen === "paused") { stage.draw(); return; }
  advance(seconds);
  stage.draw();
  showNumbers();
  if (realSeconds < 0.2) stage.watchSpeed(realSeconds);
  wakeLoop();
}

function wakeLoop() {
  if (frameRequest || document.hidden) return;
  frameRequest = requestAnimationFrame(frame);
}

// --- Input ------------------------------------------------------------------------

const KEYS = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump", ArrowDown: "slide", KeyS: "slide",
};

function listenToKeys() {
  addEventListener("keydown", (event) => {
    if (event.code === "Escape" || event.code === "KeyP") { screen === "paused" ? startRunning() : pause(); return; }
    const action = KEYS[event.code];
    if (screen === "running" && action) {
      event.preventDefault();
      if (!event.repeat) act(run, action);
      return;
    }
    const isOnButton = event.target.tagName === "BUTTON";
    if (event.code === "Space" && !isOnButton && screen !== "ending" && screen !== "running") startRunning();
  });
}

// A swipe counts as soon as it is long enough, before the finger lifts.
function listenToSwipes() {
  const view = element("view");
  let from = null;
  view.addEventListener("pointerdown", (event) => { from = { x: event.clientX, y: event.clientY }; view.setPointerCapture(event.pointerId); });
  view.addEventListener("pointermove", (event) => {
    if (!from || screen !== "running") return;
    const across = event.clientX - from.x, down = event.clientY - from.y;
    if (Math.max(Math.abs(across), Math.abs(down)) < SWIPE_DISTANCE) return;
    if (Math.abs(across) > Math.abs(down)) act(run, across > 0 ? "right" : "left");
    else act(run, down > 0 ? "slide" : "jump");
    from = null;
  });
  for (const type of ["pointerup", "pointercancel"]) view.addEventListener(type, () => { from = null; });
}

function listenToButtons() {
  element("go").addEventListener("click", (event) => { event.currentTarget.blur(); startRunning(); });
  element("pause").addEventListener("click", (event) => { event.currentTarget.blur(); pause(); });
  element("sound").addEventListener("click", (event) => {
    const isOn = sound.toggle();
    event.currentTarget.textContent = isOn ? "Sound on" : "Sound off";
  });
  for (const button of document.querySelectorAll("[data-pick]")) {
    button.addEventListener("click", () => { button.blur(); chooseWorld(button.dataset.pick); wakeLoop(); });
  }
}

function listenToPage() {
  addEventListener("resize", () => { stage.fit(); wakeLoop(); });
  addEventListener("contextmenu", (event) => event.preventDefault());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { pause(); sound.rest(); return; }
    lastFrameTime = performance.now();
    wakeLoop();
  });
}

listenToKeys();
listenToSwipes();
listenToButtons();
listenToPage();
chooseWorld("ring");
element("loading").remove();
wakeLoop();

// For checking the look by hand from the console: jump the demo ahead and draw one picture.
window.prototype = {
  show(id, seconds, change = {}) {
    if (id !== worldId) chooseWorld(id); else openMenu();
    run = createRun(id, change.seed ?? 5);
    for (let time = 0; time < seconds; time += 1 / 60) advance(1 / 60);
    Object.assign(run, change.run);
    for (let time = 0; time < (change.settle ?? 0); time += 1 / 60) advance(1 / 60);
    stage.draw();
    showNumbers();
    return { distance: Math.round(run.distance), side: run.side, danger: run.danger, calls: stage.renderer.info.render.calls };
  },
};
