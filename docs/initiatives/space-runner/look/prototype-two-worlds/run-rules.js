// The rules of a run. Pure: this file knows nothing about 3D, sound or buttons.

export const LANE_WIDTH = 2.5;
export const HALL_HEIGHT = 14; // temple only: from the floor path to the ceiling path

const RULES = {
  startSpeed: 25,
  topSpeed: 47,
  speedGain: 0.2,
  gravity: 46,
  jumpSpeed: 15.2,
  rampSpeed: 21,
  diveSpeed: -28,
  slideSeconds: 0.62,
  laneRate: 15,
  jumpMemory: 0.14,       // a jump pressed just before landing still counts
  hitDanger: 0.7,         // two hits close together end the run
  dangerFade: 0.05,
  shardRelief: 0.006,
  safeAfterHit: 1.1,
  flipSeconds: 0.85,
  viewAhead: 230,
  keepBehind: 30,
};

const WORLD_ROWS = {
  ring: { special: "ramp", every: 5 },
  temple: { special: "flip", every: 6 },
};
const FIRST_ROWS = ["wall", "low", "high", "gap"];
const ROW_KINDS = ["wall", "wall", "low", "high", "mixed", "mixed", "gap"];
const LANES = [-1, 0, 1];

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRun(world, seed) {
  const run = {
    world,
    random: createRandom(seed),
    seconds: 0, distance: 0, speed: RULES.startSpeed,
    lane: 0, across: 0, acrossSpeed: 0,
    height: 0, climbSpeed: 0, isGrounded: true,
    slideLeft: 0, wantsSlide: false, jumpWaiting: 0, safeLeft: 0,
    side: 0, flips: 0, flipShare: 1,
    danger: 0, shards: 0,
    isFalling: false, isOver: false, endReason: "",
    hazards: [], pickups: [], gates: [], spans: [{ id: 0, side: 0, start: -40, end: Infinity }],
    rowCount: 0, nextRowAt: 62, plannedSide: 0, nextId: 1,
    events: [],
  };
  planAhead(run);
  return run;
}

// --- Planning the track ------------------------------------------------

const speedAt = (distance) => Math.min(RULES.topSpeed, RULES.startSpeed + distance * 0.007);
const pickFrom = (run, list) => list[Math.floor(run.random() * list.length)];

function planAhead(run) {
  while (run.nextRowAt < run.distance + RULES.viewAhead) addRow(run);
  const oldest = run.distance - RULES.keepBehind;
  run.hazards = run.hazards.filter((hazard) => hazard.end > oldest);
  run.pickups = run.pickups.filter((pickup) => pickup.distance > oldest && !pickup.isTaken);
  run.gates = run.gates.filter((gate) => gate.distance > oldest);
  run.spans = run.spans.filter((span) => span.end > oldest);
}

function addRow(run) {
  const at = run.nextRowAt;
  const { special, every } = WORLD_ROWS[run.world];
  const isSpecial = run.rowCount >= FIRST_ROWS.length && run.rowCount % every === 0;
  const kind = isSpecial ? special : FIRST_ROWS[run.rowCount] ?? pickFrom(run, ROW_KINDS);
  rowBuilders[kind](run, at);
  run.rowCount += 1;
  const breathing = kind === "flip" || kind === "ramp" ? 1.75 : 0.98 + run.random() * 0.25;
  run.nextRowAt = at + speedAt(at) * breathing;
}

const rowBuilders = {
  wall(run, at) {
    const openLane = pickFrom(run, LANES);
    for (const lane of LANES) if (lane !== openLane) addHazard(run, "block", lane, at, 3.4);
    addShardLine(run, openLane, at - 6, 6);
  },
  low(run, at) {
    for (const lane of LANES) addHazard(run, "low", lane, at, 1.1);
    addShardArc(run, pickFrom(run, LANES), at + 0.5, 2.2, 9);
  },
  high(run, at) {
    for (const lane of LANES) addHazard(run, "high", lane, at, 1.2);
    addShardLine(run, pickFrom(run, LANES), at - 4, 5, 0.6);
  },
  mixed(run, at) {
    const passable = pickFrom(run, LANES);
    for (const lane of LANES) {
      const kind = lane === passable ? pickFrom(run, ["low", "high"]) : pickFrom(run, ["block", "block", "low", "high"]);
      addHazard(run, kind, lane, at, kind === "block" ? 3.4 : 1.1);
    }
  },
  gap(run, at) {
    const width = 6 + speedAt(at) * 0.14;
    breakPath(run, at, at + width, run.plannedSide);
    addShardArc(run, pickFrom(run, LANES), at + width / 2, 2.4, width * 0.8);
  },
  ramp(run, at) {
    const lane = pickFrom(run, LANES);
    addHazard(run, "ramp", lane, at, 6);
    for (const other of LANES) if (other !== lane) addHazard(run, "block", other, at + 16, 3.4);
    addHazard(run, "low", lane, at + 16, 1.1);
    addShardArc(run, lane, at + 6 + speedAt(at) * 0.48, 6, speedAt(at) * 0.7);
  },
  flip(run, at) {
    const nextSide = 1 - run.plannedSide;
    breakPath(run, at + 14, at - 8, nextSide);
    run.gates.push({ id: run.nextId++, distance: at, side: run.plannedSide, isUsed: false });
    run.plannedSide = nextSide;
  },
};

function breakPath(run, end, nextStart, nextSide) {
  run.spans.at(-1).end = end;
  run.spans.push({ id: run.nextId++, side: nextSide, start: nextStart, end: Infinity });
}

function addHazard(run, kind, lane, start, depth) {
  run.hazards.push({ id: run.nextId++, kind, lane, start, end: start + depth, side: run.plannedSide, isHit: false });
}

function addPickup(run, lane, distance, height) {
  run.pickups.push({ id: run.nextId++, lane, distance, height, side: run.plannedSide, isTaken: false });
}

function addShardLine(run, lane, start, count, height = 1) {
  for (let index = 0; index < count; index++) addPickup(run, lane, start + index * 2.6, height);
}

function addShardArc(run, lane, middle, top, width) {
  for (let index = 0; index < 5; index++) {
    const part = index / 4 - 0.5;
    addPickup(run, lane, middle + part * width, 1 + top * (1 - 4 * part * part));
  }
}

// --- What the player can do ----------------------------------------------

export function act(run, action) {
  if (run.isOver || run.isFalling) return;
  actions[action]?.(run);
}

const actions = {
  left(run) { changeLane(run, -1); },
  right(run) { changeLane(run, 1); },
  jump(run) { run.jumpWaiting = RULES.jumpMemory; },
  slide(run) {
    if (run.isGrounded) { startSlide(run); return; }
    run.climbSpeed = Math.min(run.climbSpeed, RULES.diveSpeed);
    run.wantsSlide = true;
  },
};

function changeLane(run, step) {
  const lane = Math.max(-1, Math.min(1, run.lane + step));
  if (lane === run.lane) return;
  run.lane = lane;
  run.events.push({ type: "lane", step });
}

function startSlide(run) {
  run.slideLeft = RULES.slideSeconds;
  run.wantsSlide = false;
  run.events.push({ type: "slide" });
}

// --- One step of time ------------------------------------------------------

export function stepRun(run, seconds) {
  if (run.isOver) return;
  run.seconds += seconds;
  const wasAt = run.distance;
  moveForward(run, seconds);
  moveAcross(run, seconds);
  moveUpAndDown(run, seconds);
  passGates(run, seconds);
  meetHazards(run);
  collectShards(run, wasAt);
  run.danger = Math.max(0, run.danger - RULES.dangerFade * seconds);
  run.safeLeft = Math.max(0, run.safeLeft - seconds);
  planAhead(run);
}

function moveForward(run, seconds) {
  const wanted = speedAt(run.distance);
  run.speed += (wanted - run.speed) * (1 - Math.exp(-1.6 * seconds));
  run.distance += run.speed * seconds;
}

function moveAcross(run, seconds) {
  const before = run.across;
  const goal = run.lane * LANE_WIDTH;
  run.across = goal + (run.across - goal) * Math.exp(-RULES.laneRate * seconds);
  run.acrossSpeed = (run.across - before) / seconds;
}

const pathBelow = (run) =>
  run.spans.some((span) => span.side === run.side && run.distance > span.start - 0.7 && run.distance < span.end + 0.7);

function moveUpAndDown(run, seconds) {
  run.slideLeft = Math.max(0, run.slideLeft - seconds);
  run.jumpWaiting = Math.max(0, run.jumpWaiting - seconds);
  if (run.isFalling) { fall(run, seconds); return; }
  if (run.isGrounded && run.jumpWaiting > 0) launch(run, RULES.jumpSpeed, "jump");
  if (rideRamp(run)) return;
  if (!run.isGrounded) flyOn(run, seconds);
  else if (!pathBelow(run)) startFall(run);
}

function launch(run, speed, type) {
  Object.assign(run, { climbSpeed: speed, isGrounded: false, slideLeft: 0, jumpWaiting: 0 });
  run.events.push({ type });
}

function flyOn(run, seconds) {
  run.climbSpeed -= RULES.gravity * seconds;
  run.height += run.climbSpeed * seconds;
  if (run.height > 0) return;
  if (!pathBelow(run)) { startFall(run); return; }
  Object.assign(run, { height: 0, climbSpeed: 0, isGrounded: true });
  run.events.push({ type: "land" });
  if (run.wantsSlide) startSlide(run);
}

function rideRamp(run) {
  const ramp = run.hazards.find((hazard) =>
    hazard.kind === "ramp" && isInLane(run, hazard) && run.distance >= hazard.start && run.distance <= hazard.end);
  const isLeavingRamp = !run.isGrounded && run.climbSpeed > 0;
  if (!ramp || run.height > 2 || isLeavingRamp) return false;
  run.height = ((run.distance - ramp.start) / (ramp.end - ramp.start)) * 1.7;
  run.isGrounded = true;
  if (run.distance + run.speed / 60 >= ramp.end) launch(run, RULES.rampSpeed, "ramp");
  return true;
}

function startFall(run) {
  run.isFalling = true;
  run.isGrounded = false;
  run.events.push({ type: "fall" });
}

function fall(run, seconds) {
  run.climbSpeed -= RULES.gravity * 0.7 * seconds;
  run.height += run.climbSpeed * seconds;
  if (run.height < -9) endRun(run, "fell");
}

function passGates(run, seconds) {
  const gate = run.gates.find((candidate) => !candidate.isUsed && run.distance >= candidate.distance);
  if (gate) {
    gate.isUsed = true;
    run.side = 1 - run.side;
    run.flips += 1;
    run.flipShare = 0;
    run.safeLeft = Math.max(run.safeLeft, RULES.flipSeconds);
    Object.assign(run, { height: Math.max(run.height, 0.1), climbSpeed: RULES.jumpSpeed * 1.05, isGrounded: false });
    run.events.push({ type: "flip" });
  }
  run.flipShare = Math.min(1, run.flipShare + seconds / RULES.flipSeconds);
}

// --- Hitting and collecting --------------------------------------------------

const isInLane = (run, thing) => Math.abs(run.across - thing.lane * LANE_WIDTH) < LANE_WIDTH * 0.52;

const isClearOf = {
  low: (run) => run.height > 0.8,
  high: (run) => run.slideLeft > 0 || run.height > 3,
  block: (run) => run.height > 3.6,
  ramp: () => true,
};

function meetHazards(run) {
  if (run.safeLeft > 0 || run.isFalling) return;
  const hazard = run.hazards.find((candidate) =>
    !candidate.isHit && candidate.side === run.side
    && run.distance > candidate.start - 0.35 && run.distance < candidate.end + 0.2
    && isInLane(run, candidate) && !isClearOf[candidate.kind](run));
  if (!hazard) return;
  hazard.isHit = true;
  run.danger += RULES.hitDanger;
  run.speed *= 0.62;
  run.safeLeft = RULES.safeAfterHit;
  run.events.push({ type: "hit", hazard });
  if (run.danger >= 1) endRun(run, "caught");
}

function endRun(run, reason) {
  run.isOver = true;
  run.endReason = reason;
  run.danger = reason === "caught" ? 1 : run.danger;
  run.events.push({ type: "over", reason });
}

function collectShards(run, wasAt) {
  for (const pickup of run.pickups) {
    const isReached = pickup.distance > wasAt - 1 && pickup.distance < run.distance + 1;
    if (!isReached || pickup.side !== run.side || !isInLane(run, pickup)) continue;
    if (Math.abs(run.height + 1 - pickup.height) > 1.7) continue;
    pickup.isTaken = true;
    run.shards += 1;
    run.danger = Math.max(0, run.danger - RULES.shardRelief);
    run.events.push({ type: "shard", pickup });
  }
}
