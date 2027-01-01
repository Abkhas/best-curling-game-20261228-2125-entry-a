// Live sweep-vs-no-sweep projection: while a stone dies, the SAME physics
// integrator runs twice from the stone's exact position/velocity — once
// unswept, once swept hard — so the player sees both rest spots, both
// zones and the metres sweeping buys, before committing the brush.
import { HOUSE } from "./match-state.js";
import { simulateGhost, speedOf } from "./physics-curl.js";
import { toScreen } from "./render-ice.js";

export function restZoneName(rest) {
  const d = Math.hypot(rest.x - HOUSE.x, rest.y - HOUSE.y);
  if (d <= HOUSE.button + 0.05) return "ON THE BUTTON";
  if (d <= HOUSE.r4) return "FOUR-FOOT";
  if (d <= HOUSE.r8) return "EIGHT-FOOT";
  if (d <= HOUSE.r12 + 0.42) return "TWELVE-FOOT";
  return rest.x < HOUSE.x ? "SHORT OF HOUSE" : "THROUGH THE HOUSE";
}
export function projectDieVsSweep(stone, steer = 0) {
  if (!stone || speedOf(stone) < 0.25) return null;
  const h = stone.handle || 1;
  const die = simulateGhost(stone.x, stone.y, stone.vx, stone.vy, h, 0, 0);
  const swept = simulateGhost(stone.x, stone.y, stone.vx, stone.vy, h, 1, steer);
  const gain = Math.max(0,
    Math.hypot(swept.rest.x - stone.x, swept.rest.y - stone.y)
    - Math.hypot(die.rest.x - stone.x, die.rest.y - stone.y));
  return { die, swept, gain, dieZone: restZoneName(die.rest),
           sweptZone: restZoneName(swept.rest) };
}
export function drawProjectionLines(ctx, proj, t) {
  if (!proj) return;
  for (const [p, colour, width] of [[proj.die, "rgba(255,255,255,0.92)", 3.5],
                                    [proj.swept, "rgba(80,255,170,0.95)", 4.5]]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath();
    p.path.forEach((q, i) => { const s = toScreen(q.x, q.y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
    ctx.stroke(); ctx.setLineDash([]);
  }
}
export function drawRestMarkers(ctx, proj, t) {
  if (!proj) return;
  const marks = [
    { rest: proj.die.rest, label: `LET DIE → ${proj.dieZone}`, ring: "#ffffff", fill: "rgba(10,32,44,0.9)", dy: -72, dx: -196 },
    { rest: proj.swept.rest, label: `SWEEP → ${proj.sweptZone} +${proj.gain.toFixed(1)}m`, ring: "#50ffaa", fill: "rgba(6,42,26,0.92)", dy: 84, dx: -196 },
  ];
  ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const mk of marks) {
    const p = toScreen(mk.rest.x, mk.rest.y);
    const pulse = 17 + Math.sin(t * 5) * 2.5;
    ctx.strokeStyle = mk.ring; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, pulse, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 7, p.y); ctx.lineTo(p.x + 7, p.y);
    ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x, p.y + 7); ctx.stroke();
    const w = ctx.measureText(mk.label).width + 22;
    // Label pills sit on clear ice left of the house, leader line to the
    // rest ring — rings/stones stay unobscured (lufiaq-leg clarity).
    const lx = Math.max(w / 2 + 8, Math.min(1016 - w / 2, p.x + mk.dx));
    ctx.strokeStyle = mk.ring; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(lx + w / 2 - 6, p.y + mk.dy);
    ctx.lineTo(p.x - pulse - 3, p.y + (mk.dy < 0 ? -8 : 8)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = mk.fill;
    ctx.beginPath(); ctx.roundRect(lx - w / 2, p.y + mk.dy - 17, w, 27, 9); ctx.fill();
    ctx.strokeStyle = mk.ring; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#fff6e6"; ctx.fillText(mk.label, lx, p.y + mk.dy + 2);
  }
  ctx.textAlign = "left";
}
