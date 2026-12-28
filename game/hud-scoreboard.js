// HUD (<=15% of frame): ends-grid scoreboard like a real curling board,
// giant LYING count, priced options, called-weight gauge, stones left.
import { CALLS, stonesLeft } from "./match-state.js";
import { WEIGHT_BANDS, speedForStopX } from "./weight-call.js";
function plate(ctx, x, y, w, h, fill = "rgba(26,18,10,0.82)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,140,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
}
export function drawEndsGrid(ctx, m, x = 596, y = 66) {
  const cw = 34, w = cw * 10 + 12;
  plate(ctx, x, y, w, 74);
  ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#ffd9a0";
  ctx.fillText("END", x + 10, y + 17);
  for (let e = 1; e <= 8; e++) ctx.fillText(String(e), x + 12 + e * cw, y + 17);
  ctx.fillText("TOT", x + 12 + 9 * cw - 4, y + 17);
  const rows = [["red", "YOU", "#ff6a55"], ["yellow", m.skip.name.split(" ")[0], "#ffd94d"]];
  rows.forEach(([team, label, colour], ri) => {
    const ry = y + 38 + ri * 24;
    ctx.fillStyle = colour; ctx.font = "800 12px system-ui, sans-serif";
    ctx.fillText(label.slice(0, 6), x + 8, ry);
    ctx.font = "700 15px system-ui, sans-serif"; ctx.fillStyle = "#fff6e6";
    for (let e = 1; e <= 8; e++) {
      const g = m.endsGrid[e - 1];
      const v = g ? g[team] : (e === m.end ? "·" : "");
      ctx.fillText(String(v), x + 12 + e * cw, ry);
    }
    ctx.font = "900 19px system-ui, sans-serif"; ctx.fillStyle = colour;
    ctx.fillText(String(m.score[team]), x + 14 + 9 * cw, ry);
  });
  // Hammer + stones left, in the board's own spirit.
  ctx.font = "800 12px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
  const hammerLabel = m.hammer === "red" ? "HAMMER YOU" : `HAMMER ${m.skip.name.split(" ")[0]}`;
  ctx.fillText(`END ${m.end}${m.extraEnd ? " (EXTRA)" : ""} · ${hammerLabel} · ${m.score.red}–${m.score.yellow}`, x + 10, y + 66 + 22);
}
export function drawTitle(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#fff3da"; ctx.font = "900 54px Georgia, serif";
  ctx.fillText("BURIED", 22, 132);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd9a0"; ctx.font = "italic 700 16px Georgia, serif";
  ctx.fillText("lying two behind the guard", 24, 156);
  ctx.restore();
}
export function drawLying(ctx, lying, subline) {
  if (!lying.team) return;
  const colour = lying.team === "red" ? "#ff5a44" : "#ffd94d";
  plate(ctx, 22, 176, 252, 104);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(lying.team === "red" ? "YOU ARE" : "THEY ARE", 38, 202);
  ctx.fillStyle = colour; ctx.font = "900 58px system-ui, sans-serif";
  ctx.fillText(`LYING ${lying.count}`, 36, 256);
  if (subline) { ctx.fillStyle = "#fff6e6"; ctx.font = "700 13px system-ui, sans-serif"; ctx.fillText(subline, 38, 274); }
}
export function drawPricedOptions(ctx, lines) {
  plate(ctx, 22, 548, 560, 72);
  ctx.font = "900 19px system-ui, sans-serif";
  lines.forEach((ln, i) => {
    ctx.fillStyle = i === 0 ? "#aef0c0" : "#ffb59d";
    ctx.fillText(ln, 38, 578 + i * 26);
  });
}
export function drawCallBar(ctx, m, selected, prices) {
  const x = 596, y = 548, cw = 82;
  CALLS.forEach((call, i) => {
    const cx = x + i * cw;
    plate(ctx, cx, y, cw - 6, 72, call === selected ? "rgba(120,52,18,0.92)" : "rgba(26,18,10,0.78)");
    ctx.fillStyle = call === selected ? "#ffe9a8" : "#e8dcc8";
    ctx.font = "900 15px system-ui, sans-serif"; ctx.fillText(`${i + 1} ${call}`, cx + 9, y + 24);
    ctx.font = "600 10.5px system-ui, sans-serif"; ctx.fillStyle = "#f4e8d2";
    wrap(ctx, prices[call].line, cx + 9, y + 42, cw - 22, 12);
  });
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line.trim(), x, yy); yy += lh; line = ""; }
    line += w + " ";
  }
  if (line.trim()) ctx.fillText(line.trim(), x, yy);
}
export function drawWeightGauge(ctx, speed, band, restLabel) {
  const x = 22, y = 300, w = 252;
  plate(ctx, x, y, w, 100);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText(`CALLED WEIGHT · ${band}`, x + 14, y + 22);
  const min = speedForStopX(17), max = speedForStopX(35);
  const gx = x + 14, gw = w - 28, gy = y + 44;
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, "#7fd4c1"); grad.addColorStop(0.55, "#ffd94d"); grad.addColorStop(1, "#ff5a44");
  ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(gx, gy, gw, 12, 6); ctx.fill();
  for (const b of WEIGHT_BANDS) {
    const bx = gx + gw * (speedForStopX(b.stopX) - min) / (max - min);
    ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(bx, gy - 3, 2, 18);
    ctx.font = "700 8.5px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
    ctx.fillText(b.name, bx - 12, gy + 26 + (WEIGHT_BANDS.indexOf(b) % 2) * 11);
  }
  const mx = gx + gw * Math.min(1, Math.max(0, (speed - min) / (max - min)));
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.moveTo(mx, gy - 8); ctx.lineTo(mx - 7, gy - 18); ctx.lineTo(mx + 7, gy - 18); ctx.closePath(); ctx.fill();
  ctx.font = "700 12px system-ui, sans-serif"; ctx.fillStyle = "#fff6e6";
  ctx.fillText(restLabel, x + 14, y + 92);
}
export function drawStonesLeft(ctx, m) {
  const x = 880, y = 176;
  plate(ctx, x, y, 122, 86);
  ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
  ctx.fillText("STONES LEFT", x + 12, y + 20);
  [["red", "#ff5a44"], ["yellow", "#ffd94d"]].forEach(([team, colour], ri) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < stonesLeft(m, team) ? colour : "rgba(255,255,255,0.16)";
      ctx.beginPath(); ctx.arc(x + 18 + i * 12.5, y + 42 + ri * 24, 5.2, 0, 7); ctx.fill();
    }
  });
}
export function drawBanner(ctx, text, sub = "", bx = 262, by = 252, bw = 500) {
  plate(ctx, bx, by, bw, sub ? 96 : 72, "rgba(30,16,8,0.88)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9a8"; ctx.font = "900 42px Georgia, serif";
  ctx.fillText(text, bx + bw / 2, by + 52);
  if (sub) { ctx.fillStyle = "#fff6e6"; ctx.font = "700 16px system-ui, sans-serif"; ctx.fillText(sub, bx + bw / 2, by + 80); }
  ctx.textAlign = "left";
}
export function drawFooter(ctx, text) {
  ctx.fillStyle = "rgba(20,12,6,0.72)"; ctx.fillRect(0, 622, 1024, 18);
  ctx.fillStyle = "#f4e0bc"; ctx.font = "600 11.5px system-ui, sans-serif";
  ctx.fillText(text, 14, 635);
}
