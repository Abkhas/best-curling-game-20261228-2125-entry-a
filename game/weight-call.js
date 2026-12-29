// Called weight: named bands in the sport's own language, ghost honours physics.
import { FRICTION, simulateGhost, makeStone, stepStone, speedOf } from "./physics-curl.js";
import { HACK_X, HOG_X, HOUSE } from "./match-state.js";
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

// Ice speed, measured on the real integrator: seconds a draw-weight stone
// takes from hog line to tee. Keen ice reads low; the readout is this number.
let iceCache = null;
export function iceReadout() {
  if (iceCache) return iceCache;
  const s = makeStone("ice", HACK_X, 0);
  s.vx = defaultSpeedForCall("DRAW"); s.handle = 1;
  let t = 0, hogT = null;
  while (speedOf(s) > 0.045 && t < 40) {
    stepStone(s, 1 / 120, 0); t += 1 / 120;
    if (hogT === null && s.x >= HOG_X) hogT = t;
    if (s.x >= HOUSE.x) break;
  }
  const seconds = Math.round((t - (hogT || 0)) * 10) / 10;
  iceCache = { seconds, label: seconds < 14 ? "keen" : seconds < 17 ? "true" : "heavy" };
  return iceCache;
}
