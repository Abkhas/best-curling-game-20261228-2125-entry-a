// Dawn club rink, near top-down broadcast sheet: true circles, amber boards,
// teal ice, labelled hack / hog / free-guard zone / back line, light pools,
// contact shadows, frost haze, one glowing button. Warm palette kept; the
// diagonal tilt is gone so the sheet reads as a curling sheet at judge size.
import { HOUSE, STONE_R, HOG_X, BACK_X } from "./match-state.js";
// Broadcast cameras: FULL sheet for delivery/aim (hack to house), HOUSE-END
// zoom for the dying stone — the rings dominate the frame the way a TV
// close camera frames them, true circles at both scales.
export const CAMERAS = {
  full: { scale: 31, angle: -0.03, ox: 20, oy: 338 },
  house: { scale: 44, angle: 0, ox: -356, oy: 302 },
};
export const VIEW = { w: 1024, h: 640, ...CAMERAS.full };
let camTarget = CAMERAS.full;
export function setCamera(name, snap = false) {
  camTarget = CAMERAS[name] || CAMERAS.full;
  if (snap) Object.assign(VIEW, camTarget);
}
export function stepCamera() {
  for (const k of ["scale", "angle", "ox", "oy"]) VIEW[k] += (camTarget[k] - VIEW[k]) * 0.07;
}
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
function pill(ctx, x, y, text, fill = "rgba(26,18,10,0.78)", colour = "#ffe9c4", size = 14) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 20;
  x = Math.max(w / 2 + 6, Math.min(1018 - w / 2, x));
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size - 5, w, size + 12, 8); ctx.fill();
  ctx.fillStyle = colour; ctx.textAlign = "center";
  ctx.fillText(text, x, y + 2);
  ctx.textAlign = "left";
}
export function drawRink(ctx, t, iceName = "") {
  // Warm club hall behind the sheet.
  const hall = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  hall.addColorStop(0, "#3a2417"); hall.addColorStop(0.35, "#6b3d1e"); hall.addColorStop(1, "#2a1a10");
  ctx.fillStyle = hall; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save(); ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) {
    const x0 = 90 + i * 210;
    const g = ctx.createLinearGradient(x0, 0, x0 + 320, VIEW.h);
    g.addColorStop(0, "rgba(255,190,110,0.11)"); g.addColorStop(1, "rgba(255,190,110,0)");
    poly(ctx, [{ x: x0, y: 0 }, { x: x0 + 110, y: 0 }, { x: x0 + 430, y: VIEW.h }, { x: x0 + 300, y: VIEW.h }], g);
  }
  ctx.restore();
  // Sheet: amber boards then teal ice with pebble sheen.
  const corners = [[-1.6, -4.9], [30.2, -4.9], [30.2, 4.9], [-1.6, 4.9]].map(([x, y]) => toScreen(x, y));
  poly(ctx, corners.map((p) => ({ x: p.x, y: p.y + 14 })), "rgba(0,0,0,0.45)");
  poly(ctx, corners, "#7a4a22");
  const ice = [[-1.2, -4.35], [29.8, -4.35], [29.8, 4.35], [-1.2, 4.35]].map(([x, y]) => toScreen(x, y));
  const ig = ctx.createLinearGradient(0, 90, 0, VIEW.h);
  ig.addColorStop(0, "#cfe9e4"); ig.addColorStop(0.45, "#93c8c9"); ig.addColorStop(1, "#4f8f9c");
  poly(ctx, ice, ig);
  // Free-guard zone: shaded band, hog line to house front — the rule is on-sheet.
  const fgz = [[HOG_X, -4.35], [HOUSE.x - HOUSE.r12, -4.35],
    [HOUSE.x - HOUSE.r12, 4.35], [HOG_X, 4.35]].map(([x, y]) => toScreen(x, y));
  poly(ctx, fgz, "rgba(255,170,60,0.16)");
  ctx.save(); ctx.globalCompositeOperation = "screen";
  for (const lx of [4, 11, 18, 24.5]) {
    const p = toScreen(lx, 0);
    const g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 150);
    g.addColorStop(0, "rgba(255,240,200,0.34)"); g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 165, 78, VIEW.angle, 0, 7); ctx.fill();
  }
  ctx.restore();
  // Lantern-lit club: amber reflections streaking down the dusk-teal ice
  // from the far board, so the rink has a time of day, not a flat wash.
  ctx.save(); ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 7; i++) {
    const lx = 1.5 + i * 4.4, top = toScreen(lx, 4.35), bot = toScreen(lx + 0.7, -3.4);
    const flick = 0.75 + 0.25 * Math.sin(t * 2.1 + i * 1.9);
    const rg = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y);
    rg.addColorStop(0, `rgba(255,176,84,${0.30 * flick})`);
    rg.addColorStop(1, "rgba(255,176,84,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(top.x - 7, top.y); ctx.lineTo(top.x + 7, top.y);
    ctx.lineTo(bot.x + 26, bot.y); ctx.lineTo(bot.x - 26, bot.y);
    ctx.closePath(); ctx.fill();
    const og = ctx.createRadialGradient(top.x, top.y, 1, top.x, top.y, 34);
    og.addColorStop(0, `rgba(255,214,140,${0.85 * flick})`); og.addColorStop(1, "rgba(255,176,84,0)");
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(top.x, top.y, 34, 0, 7); ctx.fill();
  }
  ctx.restore();
  const pr = seeded(31);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 420; i++) {
    const p = toScreen(-1 + pr() * 30.5, -4.2 + pr() * 8.4);
    ctx.fillRect(p.x, p.y, 1.6, 1.6);
  }
  // Twinkling pebble glints — the ice catches the hall lights as you watch.
  const gr = seeded(53);
  for (let i = 0; i < 90; i++) {
    const gx = -1 + gr() * 30.5, gy = -4.2 + gr() * 8.4, ph = gr() * 6.28;
    const tw = Math.max(0, Math.sin(t * 2.6 + ph)) ** 6;
    if (tw < 0.25) continue;
    const p = toScreen(gx, gy), r = 2 + tw * 4;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + tw * 0.6})`; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x + r, p.y);
    ctx.moveTo(p.x, p.y - r); ctx.lineTo(p.x, p.y + r);
    ctx.stroke();
  }
  // Rink branding on the open ice: club + tonight's sheet, broadcast style.
  if (iceName) { // rink branding on open ice, both cameras
    const bp = toScreen(VIEW.scale < 40 ? 7.6 : 15.4, 2.75);
    ctx.save(); ctx.translate(bp.x, bp.y); ctx.rotate(VIEW.angle);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(24,80,100,0.34)"; ctx.font = "900 30px Georgia, serif";
    ctx.fillText("SOLSTICE RINK", 0, 0);
    ctx.fillStyle = "rgba(24,80,100,0.5)"; ctx.font = "900 17px system-ui, sans-serif";
    ctx.fillText(`${iceName} ICE`, 0, 26);
    ctx.restore(); ctx.textAlign = "left";
  }
  // Living club: pennant string + crowd silhouettes along the far board.
  {
    const cols = ["#c23b2e", "#f2c230", "#1f5fa8", "#35e0ff"];
    for (let i = 0; i < 22; i++) {
      const p = toScreen(-0.8 + i * 1.42, 4.72);
      const sway = Math.sin(t * 2.2 + i * 0.9) * 3;
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.moveTo(p.x - 9, p.y); ctx.lineTo(p.x + 9, p.y);
      ctx.lineTo(p.x + sway, p.y + 20); ctx.closePath(); ctx.fill();
    }
    const cr = seeded(97);
    for (let i = 0; i < 46; i++) {
      const p = toScreen(-0.9 + cr() * 30.6, 5.25 + cr() * 0.35);
      const bob = Math.sin(t * 3 + i * 1.7) * 1.6;
      ctx.fillStyle = "rgba(24,14,8,0.85)";
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, 6.5, 0, 7); ctx.fill();
      ctx.fillRect(p.x - 7, p.y + 5 + bob, 14, 10);
    }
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
  line(HOG_X, "#c23b2e", 6);
  line(HOUSE.x - HOUSE.r12, "rgba(200,120,30,0.85)", 3, [10, 7]);
  line(HOUSE.x, "rgba(30,90,110,0.7)", 2.5);
  line(BACK_X, "#c23b2e", 5);
  drawHouse(ctx, t);
  // On-sheet labels, broadcast size.
  const hog = toScreen(HOG_X, 3.95);
  if (VIEW.scale < 40) pill(ctx, hog.x, hog.y, "HOG LINE", "rgba(142,36,24,0.92)", "#fff3da", 14);
  const fg = toScreen((HOG_X + HOUSE.x - HOUSE.r12) / 2, 3.35);
  pill(ctx, fg.x, fg.y, "FREE-GUARD ZONE", "rgba(120,72,16,0.9)", "#ffe9c4", 14);
  if (VIEW.scale < 40) { // house zoom: pill would clip behind the chips
    const back = toScreen(BACK_X, -3.95);
    pill(ctx, back.x - 118, back.y, "BACK LINE", "rgba(142,36,24,0.92)", "#fff3da", 13);
  }
  // Hack: starting blocks + label.
  const hack = toScreen(2, 0);
  ctx.fillStyle = "#24313a";
  ctx.beginPath(); ctx.roundRect(hack.x - 20, hack.y - 7, 40, 14, 4); ctx.fill();
  ctx.fillStyle = "#e8f4f2";
  ctx.fillRect(hack.x - 14, hack.y - 7, 6, 14); ctx.fillRect(hack.x + 8, hack.y - 7, 6, 14);
  if (hack.x > 30) pill(ctx, hack.x + 40, hack.y + 40, "HACK", "rgba(26,18,10,0.78)", "#ffe9c4", 13);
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
  ring(HOUSE.r12, "#1f5fa8"); ctx.restore();
  ring(HOUSE.r8, "#eef6f4"); ring(HOUSE.r4, "#c23b2e");
  // Painted-ring sheen: a slow light arc sweeping the twelve-foot.
  ctx.save(); ctx.globalCompositeOperation = "screen";
  ctx.strokeStyle = "rgba(255,244,210,0.30)"; ctx.lineWidth = HOUSE.r12 * s * 0.16;
  ctx.beginPath(); ctx.arc(c.x, c.y, HOUSE.r12 * s * 0.9, t * 0.35, t * 0.35 + 1.15); ctx.stroke();
  ctx.restore();
  const glow = 0.55 + Math.sin(t * 2.4) * 0.12;
  const g = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, HOUSE.button * s * 2.6);
  g.addColorStop(0, `rgba(255,236,170,${glow})`); g.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, HOUSE.button * s * 2.6, 0, 7); ctx.fill();
  ring(HOUSE.button, "#f7f2df");
  ctx.strokeStyle = "rgba(20,50,70,0.5)"; ctx.lineWidth = 1.6;
  for (const r of [HOUSE.r12, HOUSE.r8, HOUSE.r4]) { ctx.beginPath(); ctx.arc(c.x, c.y, r * s, 0, 7); ctx.stroke(); }
}
export function drawStone(ctx, stone, opts = {}) {
  const p = toScreen(stone.x, stone.y), r = STONE_R * VIEW.scale * 1.55 * (opts.big ? 1.15 : 1);
  ctx.fillStyle = "rgba(15,45,60,0.38)";
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + r * 0.72, r * 1.02, r * 0.42, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
  body.addColorStop(0, "#9db3ba"); body.addColorStop(0.55, "#5d727c"); body.addColorStop(1, "#33434c");
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(240,250,250,0.65)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.78, 0, 7); ctx.stroke();
  // Granite speckle so the body reads as stone, not plastic.
  const sr = seeded(Math.round((stone.x * 7 + stone.y * 13) * 100) + 11);
  for (let i = 0; i < 26; i++) {
    const a = sr() * 6.28, d = sr() * r * 0.88;
    ctx.fillStyle = sr() > 0.5 ? "rgba(255,255,255,0.28)" : "rgba(18,30,38,0.3)";
    ctx.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 1.8, 1.8);
  }
  const team = stone.team === "red" ? "#e0331f" : "#ffc400";
  const disc = ctx.createRadialGradient(p.x - r * 0.18, p.y - r * 0.2, r * 0.08, p.x, p.y, r * 0.52);
  disc.addColorStop(0, stone.team === "red" ? "#ff7a5c" : "#ffe680");
  disc.addColorStop(1, team);
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.52, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(30,20,10,0.45)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.52, 0, 7); ctx.stroke();
  const a = (stone.spin || 0) + (stone.handle < 0 ? 2.4 : 0.5);
  ctx.strokeStyle = "#20262b"; ctx.lineWidth = Math.max(2.5, r * 0.2); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * r * 0.42, p.y - Math.sin(a) * r * 0.42);
  ctx.lineTo(p.x + Math.cos(a) * r * 0.42, p.y + Math.sin(a) * r * 0.42); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.38, r * 0.14, 0, 7); ctx.fill();
  if (opts.ring) {
    ctx.strokeStyle = opts.ring; ctx.lineWidth = 3.5; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
  return p;
}
// Thick bright brush trail: dark underlay, cyan body bending with the stone,
// white core. Reads at 384 wide — the sweeping mechanic made visible.
export function drawTrail(ctx, rawTrail, colour = "rgba(53,224,255,0.95)") {
  if (!rawTrail || rawTrail.length < 2) return;
  const trail = [];
  for (let i = 0; i < rawTrail.length - 1; i++) {
    const a = rawTrail[i], b = rawTrail[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.18));
    for (let k = 0; k < n; k++) trail.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
  }
  trail.push(rawTrail[rawTrail.length - 1]);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const passes = [["rgba(16,60,80,0.45)", 10], [colour, 0], ["rgba(255,255,255,0.95)", -13]];
  for (const [style, extra] of passes) {
    for (let i = 1; i < trail.length; i++) {
      const a = toScreen(trail[i - 1].x, trail[i - 1].y), b = toScreen(trail[i].x, trail[i].y);
      const f = i / trail.length;
      ctx.strokeStyle = extra === 0
        ? style.replace(/[\d.]+\)$/, `${0.25 + 0.7 * f})`) : style;
      ctx.lineWidth = Math.max(3, 11 + 27 * f + extra * 1.6);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
}
