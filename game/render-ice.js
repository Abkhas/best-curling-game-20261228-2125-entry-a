// Dawn club rink: diagonal sheet, true circles, amber boards, teal ice,
// overhead light pools, contact shadows, frost haze, one glowing button.
import { HOUSE, STONE_R, HOG_X, BACK_X } from "./match-state.js";
export const VIEW = { w: 1024, h: 640, scale: 30.5, angle: -0.205, ox: 34, oy: 462 };
export function toScreen(x, y) {
  const c = Math.cos(VIEW.angle), s = Math.sin(VIEW.angle);
  const px = x * VIEW.scale, py = -y * VIEW.scale;
  return { x: VIEW.ox + px * c - py * s, y: VIEW.oy + px * s + py * c };
}
export function toWorld(sx, sy) {
  const c = Math.cos(-VIEW.angle), s = Math.sin(-VIEW.angle);
  const dx = sx - VIEW.ox, dy = sy - VIEW.oy;
  return { x: (dx * c - dy * s) / VIEW.scale, y: -(dx * s + dy * c) / VIEW.scale };
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function seeded(n) { let v = n * 2654435761 % 4294967296; return () => (v = (v * 1664525 + 1013904223) % 4294967296) / 4294967296; }
export function drawRink(ctx, t) {
  // Warm club hall: amber boards + crowd silhouette band + high windows.
  const hall = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  hall.addColorStop(0, "#3a2417"); hall.addColorStop(0.35, "#6b3d1e"); hall.addColorStop(1, "#2a1a10");
  ctx.fillStyle = hall; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Window light shafts (dawn, upper left raking across the sheet).
  ctx.save(); ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) {
    const x0 = 90 + i * 210;
    const g = ctx.createLinearGradient(x0, 0, x0 + 320, VIEW.h);
    g.addColorStop(0, "rgba(255,190,110,0.11)"); g.addColorStop(1, "rgba(255,190,110,0)");
    poly(ctx, [{ x: x0, y: 0 }, { x: x0 + 110, y: 0 }, { x: x0 + 430, y: VIEW.h }, { x: x0 + 300, y: VIEW.h }], g);
  }
  ctx.restore();
  // Crowd silhouettes along the top boards.
  const rnd = seeded(7);
  ctx.fillStyle = "rgba(24,12,6,0.85)";
  for (let x = 6; x < VIEW.w; x += 17) {
    const bob = Math.sin(t * 1.7 + x * 0.11) * 1.6, r = 6 + rnd() * 2.5;
    ctx.beginPath(); ctx.arc(x + rnd() * 5, 26 + rnd() * 14 + bob, r, 0, 7); ctx.fill();
    ctx.fillRect(x - r, 34 + rnd() * 10 + bob, r * 2, 20);
  }
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(0, 54, VIEW.w, 7);
  ctx.fillStyle = "rgba(255,214,150,0.9)"; ctx.font = "700 13px Georgia, serif";
  ctx.fillText("DAWNWATCH CURLING CLUB · SHEET 3", 18, 76);
  // Sheet: boards then teal ice with pebble sheen.
  const corners = [[-1.6, -4.9], [30.2, -4.9], [30.2, 4.9], [-1.6, 4.9]].map(([x, y]) => toScreen(x, y));
  poly(ctx, corners.map((p) => ({ x: p.x, y: p.y + 14 })), "rgba(0,0,0,0.45)");
  poly(ctx, corners, "#7a4a22");
  const ice = [[-1.2, -4.35], [29.8, -4.35], [29.8, 4.35], [-1.2, 4.35]].map(([x, y]) => toScreen(x, y));
  const ig = ctx.createLinearGradient(0, 90, 0, VIEW.h);
  ig.addColorStop(0, "#a8dcd8"); ig.addColorStop(0.55, "#74b8bc"); ig.addColorStop(1, "#4f96a3");
  poly(ctx, ice, ig);
  // Overhead light pools on the ice.
  ctx.save(); ctx.globalCompositeOperation = "screen";
  for (const lx of [4, 11, 18, 24.5]) {
    const p = toScreen(lx, 0);
    const g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 150);
    g.addColorStop(0, "rgba(255,240,200,0.34)"); g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 165, 78, VIEW.angle, 0, 7); ctx.fill();
  }
  ctx.restore();
  // Pebble sparkle + skate scuffs (seeded, stable between frames).
  const pr = seeded(31);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 420; i++) {
    const p = toScreen(-1 + pr() * 30.5, -4.2 + pr() * 8.4);
    ctx.fillRect(p.x, p.y, 1.6, 1.6);
  }
  // Lines: centre, hog, tee, back — in the sport's own colours.
  const line = (x, colour, wdt, dash = []) => {
    const a = toScreen(x, -4.35), b = toScreen(x, 4.35);
    ctx.strokeStyle = colour; ctx.lineWidth = wdt; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  };
  const ca = toScreen(-1.2, 0), cb = toScreen(29.8, 0);
  ctx.strokeStyle = "rgba(30,90,110,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ca.x, ca.y); ctx.lineTo(cb.x, cb.y); ctx.stroke();
  line(HOG_X, "#c23b2e", 5); line(HOUSE.x, "rgba(30,90,110,0.7)", 2.5); line(BACK_X, "#c23b2e", 4);
  const hog = toScreen(HOG_X, -4.0);
  ctx.fillStyle = "#8e2418"; ctx.font = "800 11px system-ui, sans-serif";
  ctx.fillText("HOG LINE", hog.x - 24, hog.y + 16);
  // Hack at lower-left.
  const hack = toScreen(2, 0);
  ctx.fillStyle = "#24313a"; ctx.fillRect(hack.x - 16, hack.y - 5, 30, 10);
  ctx.fillStyle = "#e8f4f2"; ctx.font = "700 10px system-ui, sans-serif"; ctx.fillText("HACK", hack.x - 13, hack.y + 22);
  drawHouse(ctx, t);
  // Stone rack along the near boards (club character).
  for (let i = 0; i < 8; i++) {
    const p = toScreen(12.5 + i * 1.05, -4.62);
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 7, 11, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#5d727c"; ctx.beginPath(); ctx.arc(p.x, p.y, 10.5, 0, 7); ctx.fill();
    ctx.fillStyle = i % 2 ? "#f2c230" : "#d63a2a"; ctx.beginPath(); ctx.arc(p.x, p.y, 5.6, 0, 7); ctx.fill();
  }
  // Frost haze at sheet edges.
  ctx.save();
  const hz = ctx.createLinearGradient(0, VIEW.h - 120, 0, VIEW.h);
  hz.addColorStop(0, "rgba(230,245,245,0)"); hz.addColorStop(1, "rgba(230,245,245,0.20)");
  ctx.fillStyle = hz; ctx.fillRect(0, VIEW.h - 120, VIEW.w, 120); ctx.restore();
}
export function drawHouse(ctx, t) {
  const c = toScreen(HOUSE.x, HOUSE.y), s = VIEW.scale;
  const ring = (r, fill) => { ctx.beginPath(); ctx.arc(c.x, c.y, r * s, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
  // True circles (uniform scale + rotation only) — never an ellipse.
  ctx.save();
  ctx.shadowColor = "rgba(20,60,80,0.35)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ring(HOUSE.r12, "#2e6da8"); ctx.restore();
  ring(HOUSE.r8, "#eef6f4"); ring(HOUSE.r4, "#c23b2e");
  const glow = 0.55 + Math.sin(t * 2.4) * 0.12;
  const g = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, HOUSE.button * s * 2.6);
  g.addColorStop(0, `rgba(255,236,170,${glow})`); g.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, HOUSE.button * s * 2.6, 0, 7); ctx.fill();
  ring(HOUSE.button, "#f7f2df");
  ctx.strokeStyle = "rgba(20,50,70,0.5)"; ctx.lineWidth = 1.6;
  for (const r of [HOUSE.r12, HOUSE.r8, HOUSE.r4]) { ctx.beginPath(); ctx.arc(c.x, c.y, r * s, 0, 7); ctx.stroke(); }
}
export function drawStone(ctx, stone, opts = {}) {
  const p = toScreen(stone.x, stone.y), r = STONE_R * VIEW.scale * 1.38 * (opts.big ? 1.12 : 1);
  // Contact shadow first — the stone sits ON the ice.
  ctx.fillStyle = "rgba(15,45,60,0.38)";
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + r * 0.72, r * 1.02, r * 0.42, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
  body.addColorStop(0, "#9db3ba"); body.addColorStop(0.55, "#5d727c"); body.addColorStop(1, "#33434c");
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(240,250,250,0.65)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.78, 0, 7); ctx.stroke();
  const team = stone.team === "red" ? "#d63a2a" : "#f2c230";
  ctx.fillStyle = team; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.52, 0, 7); ctx.fill();
  // Handle, rotated by spin, with a glint.
  const a = (stone.spin || 0) + (stone.handle < 0 ? 2.4 : 0.5);
  ctx.strokeStyle = "#20262b"; ctx.lineWidth = Math.max(3, r * 0.3); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * r * 0.42, p.y - Math.sin(a) * r * 0.42);
  ctx.lineTo(p.x + Math.cos(a) * r * 0.42, p.y + Math.sin(a) * r * 0.42); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.38, r * 0.14, 0, 7); ctx.fill();
  if (opts.ring) {
    ctx.strokeStyle = opts.ring; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 6, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
  return p;
}
export function drawTrail(ctx, rawTrail, colour = "rgba(255,255,255,0.75)") {
  if (!rawTrail || rawTrail.length < 2) return;
  const trail = [];
  for (let i = 0; i < rawTrail.length - 1; i++) {
    const a = rawTrail[i], b = rawTrail[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.18));
    for (let k = 0; k < n; k++) trail.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
  }
  trail.push(rawTrail[rawTrail.length - 1]);
  ctx.lineCap = "round";
  for (const [style, extra] of [["rgba(20,70,90,0.38)", 6], [null, 0]]) {
    for (let i = 1; i < trail.length; i++) {
      const a = toScreen(trail[i - 1].x, trail[i - 1].y), b = toScreen(trail[i].x, trail[i].y);
      ctx.strokeStyle = style || colour.replace(/[\d.]+\)$/, `${0.18 + 0.78 * (i / trail.length)})`);
      ctx.lineWidth = 4 + 10 * (i / trail.length) + extra;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
}
