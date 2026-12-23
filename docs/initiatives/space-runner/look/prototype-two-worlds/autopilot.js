// Plays by itself: the moving picture behind the menu, and the test player.
import { act, LANE_WIDTH } from "./run-rules.js";

const LANES = [-1, 0, 1];

export function steerByItself(run) {
  if (run.isOver || run.isFalling) return;
  const bestLane = pickLane(run);
  const isSettled = Math.abs(run.across - run.lane * LANE_WIDTH) < 0.4;
  if (bestLane !== run.lane && isSettled) act(run, bestLane > run.lane ? "right" : "left");
  dodge(run);
}

const secondsTo = (run, distance) => (distance - run.distance) / run.speed;

function pickLane(run) {
  const costs = LANES.map((lane) => ({ lane, cost: laneCost(run, lane) }));
  return costs.reduce((best, option) => (option.cost < best.cost ? option : best)).lane;
}

function laneCost(run, lane) {
  const nextRow = run.hazards.find((hazard) => hazard.side === run.side && hazard.end > run.distance);
  if (!nextRow) return Math.abs(lane - run.lane);
  const inLane = run.hazards.filter((hazard) => hazard.lane === lane && hazard.side === run.side
    && hazard.end > run.distance && hazard.start < nextRow.start + 4);
  const blockCost = inLane.some((hazard) => hazard.kind === "block") ? 100 : 0;
  const rampBonus = inLane.some((hazard) => hazard.kind === "ramp") ? -20 : 0;
  const shardBonus = run.pickups.filter((pickup) => pickup.lane === lane && Math.abs(pickup.distance - nextRow.start) < 12).length;
  return blockCost + rampBonus - shardBonus + Math.abs(lane - run.lane) * 0.5;
}

function dodge(run) {
  if (!run.isGrounded) return;
  const next = run.hazards.find((hazard) => hazard.lane === run.lane && hazard.side === run.side
    && hazard.end > run.distance && (hazard.kind === "low" || hazard.kind === "high"));
  if (next && secondsTo(run, next.start) < 0.2) act(run, next.kind === "low" ? "jump" : slideOnce(run));
  const span = run.spans.find((candidate) => candidate.side === run.side && candidate.end > run.distance && candidate.start <= run.distance);
  const isFlipComing = run.gates.some((gate) => !gate.isUsed && gate.distance < run.distance + 30);
  if (span && !isFlipComing && secondsTo(run, span.end) < 0.1) act(run, "jump");
}

const slideOnce = (run) => (run.slideLeft > 0 ? "" : "slide");
