// Real stone physics: pebble friction, late curl, sweeping bend, collisions.
// Curl grows as the stone dies (lateral accel ~ rotation / speed), so the
// last metres bend most — exactly where sweeping can still buy distance.
import { STONE_R, BACK_X, SIDE_Y, HOG_X } from "./match-state.js";
import { currentIce } from "./ice-sheets.js";
export const FRICTION = 0.52; // units/s^2 on fresh pebble
export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, handle: 1, spin: 0, moving: false, trail: [], id: Math.random().toString(36).slice(2, 7) };
}
export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function stepStone(s, dt, sweep = 0, steer = 0) {
  const sp = speedOf(s);
  if (sp <= 0.001) { s.vx = s.vy = 0; s.moving = false; return; }
  s.moving = true;
  const ux = s.vx / sp, uy = s.vy / sp;
  // Curl: perpendicular accel, stronger as speed falls; sweeping straightens it.
  const ice = currentIce();
  const curl = s.handle * 0.30 / (sp + 0.55) * (1 - 0.55 * sweep) * ice.curl; // late bend, sweep straightens, sheet scales it
  const px = uy, py = -ux; // +handle (in-turn) bends toward -y, late
  const fric = FRICTION * ice.friction * (1 - 0.48 * sweep);
  // Sweep steering: brushing one side nudges the line (A/D while sweeping).
  const steerAccel = steer * sweep * 0.08;
  s.vx += (px * curl - ux * fric + px * steerAccel) * dt;
  s.vy += (py * curl - uy * fric + py * steerAccel) * dt;
  s.spin += s.handle * dt * 2.2;
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (speedOf(s) < 0.045) { s.vx = s.vy = 0; s.moving = false; }
}
export function collideStones(stones, onHit) {
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy, along = rvx * nx + rvy * ny;
    if (along >= 0) continue;
    const rest = 0.92, impulse = -(1 + rest) * along / 2;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    a.moving = b.moving = true;
    if (onHit) onHit(a, b, Math.abs(along));
  }
}
export function stepWorld(stones, dt, sweepStone = null, sweep = 0, onHit = null, steer = 0) {
  const sub = 4, h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) stepStone(s, h, s === sweepStone ? sweep : 0, s === sweepStone ? steer : 0);
    collideStones(stones, k === 0 ? onHit : null);
  }
}
export function anyMoving(stones) { return stones.some((s) => speedOf(s) > 0.05); }
export function outOfPlay(s, thrownCount) {
  if (s.x > BACK_X || Math.abs(s.y) > SIDE_Y) return "out";
  if (thrownCount > 0 && s.x < HOG_X && speedOf(s) === 0) return "hogged";
  return null;
}
// Ghost rest-spot uses the SAME integrator as the live stone (criterion 3:
// the called weight must match the shot played). Collisions ignored in ghost.
export function simulateGhost(x, y, vx, vy, handle, sweep = 0, steer = 0) {
  const s = makeStone("ghost", x, y); s.vx = vx; s.vy = vy; s.handle = handle;
  const path = [{ x, y }];
  for (let t = 0; t < 30 && speedOf(s) > 0.045; t += 1 / 60) {
    stepStone(s, 1 / 60, sweep, steer);
    if (path.length === 0 || Math.hypot(s.x - path[path.length - 1].x, s.y - path[path.length - 1].y) > 0.55) path.push({ x: s.x, y: s.y });
    if (s.x > BACK_X + 1) break;
  }
  return { rest: { x: s.x, y: s.y }, path };
}
