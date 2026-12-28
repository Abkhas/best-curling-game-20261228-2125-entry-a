// Called weight: named bands in the sport's own language, ghost honours physics.
import { FRICTION, simulateGhost } from "./physics-curl.js";
import { HACK_X, HOUSE } from "./match-state.js";
export const WEIGHT_BANDS = [
  { name: "GUARD", stopX: 19.4 }, { name: "DRAW", stopX: 23.2 }, { name: "TEE", stopX: 24.0 },
  { name: "HACK", stopX: 25.6 }, { name: "HIT", stopX: 30.5 }, { name: "PEEL", stopX: 34.0 },
];
export function speedForStopX(stopX) {
  return Math.sqrt(Math.max(0.1, 2 * FRICTION * (stopX - HACK_X)));
}
export function bandForSpeed(speed) {
  let best = WEIGHT_BANDS[0];
  for (const b of WEIGHT_BANDS) if (Math.abs(speedForStopX(b.stopX) - speed) < Math.abs(speedForStopX(best.stopX) - speed)) best = b;
  return best.name;
}
export function callWeight(speed) {
  const ghost = simulateGhost(HACK_X, 0, speed, 0, 1);
  return { band: bandForSpeed(speed), restX: ghost.rest.x, pastTee: ghost.rest.x - HOUSE.x };
}
export function defaultSpeedForCall(call) {
  return { DRAW: speedForStopX(23.6), GUARD: speedForStopX(19.6), FREEZE: speedForStopX(23.9),
    HIT: speedForStopX(30.5), PEEL: speedForStopX(34) }[call];
}
