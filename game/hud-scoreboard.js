// HUD: broadcast header strip, ends-grid + skip ladder, giant LYING count,
// priced shot calls, called-weight gauge, sweep stamina, AI skip chip.
// Fewer, larger blocks — every number is a live system, readable at 384 wide.
import { CALLS, SKIPS, stonesLeft } from "./match-state.js";
import { WEIGHT_BANDS, speedForStopX, iceReadout } from "./weight-call.js";
function plate(ctx, x, y, w, h, fill = "rgba(26,18,10,0.85)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,140,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
}
// Broadcast strip: END 7/8 · HAMMER YOU · YOU 5–5 INES VARGAS · stones · ice.
export function drawBroadcastStrip(ctx, m) {
  ctx.fillStyle = "rgba(20,12,6,0.92)"; ctx.fillRect(0, 0, 1024, 56);
  ctx.fillStyle = "#c23b2e"; ctx.fillRect(0, 56, 1024, 3);
  const hammer = m.hammer === "red" ? "HAMMER YOU" : `HAMMER ${m.skip.name.split(" ")[0]}`;
  ctx.fillStyle = "#fff3da"; ctx.font = "900 26px system-ui, sans-serif";
  ctx.fillText(`END ${m.end}/${m.endsTotal}${m.extraEnd ? " EXTRA" : ""} · ${hammer} · YOU ${m.score.red}–${m.score.yellow} ${m.skip.name}`, 18, 38);
  // Stones left, both colours, as dots.
  const x = 806;
  ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
  ctx.fillText("STONES LEFT", x, 16);
  [["red", "#ff5a44"], ["yellow", "#ffd94d"]].forEach(([team, colour], ri) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < stonesLeft(m, team) ? colour : "rgba(255,255,255,0.18)";
      ctx.beginPath(); ctx.arc(x + 6 + i * 13, 30 + ri * 15, 5, 0, 7); ctx.fill();
    }
  });
  const ice = iceReadout();
  ctx.fillStyle = "#aef0c0"; ctx.font = "900 15px system-ui, sans-serif";
  ctx.fillText(`ICE ${ice.seconds}s`, 922, 30);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "700 11px system-ui, sans-serif";
  ctx.fillText(`hog→tee · ${ice.label}`, 922, 47);
}
export function drawEndsGrid(ctx, m, x = 560, y = 68) {
  const cw = 40, w = cw * 10 + 14;
  plate(ctx, x, y, w, 122);
  ctx.font = "800 12px system-ui, sans-serif"; ctx.fillStyle = "#ffd9a0";
  ctx.fillText("END", x + 10, y + 20);
  for (let e = 1; e <= 8; e++) ctx.fillText(String(e), x + 16 + e * cw, y + 20);
  ctx.fillText("TOT", x + 12 + 9 * cw, y + 20);
  const rows = [["red", "YOU", "#ff6a55"], ["yellow", m.skip.name.split(" ")[0], "#ffd94d"]];
  rows.forEach(([team, label, colour], ri) => {
    const ry = y + 46 + ri * 27;
    ctx.fillStyle = colour; ctx.font = "900 14px system-ui, sans-serif";
    ctx.fillText(label.slice(0, 6), x + 8, ry);
    ctx.font = "700 17px system-ui, sans-serif"; ctx.fillStyle = "#fff6e6";
    for (let e = 1; e <= 8; e++) {
      const g = m.endsGrid[e - 1];
      const v = g ? g[team] : (e === m.end ? "·" : "");
      ctx.fillText(String(v), x + 16 + e * cw, ry);
    }
    ctx.font = "900 22px system-ui, sans-serif"; ctx.fillStyle = colour;
    ctx.fillText(String(m.score[team]), x + 16 + 9 * cw, ry);
  });
  // Skip ladder: 4 named rival skips, current one lit — scale proof on-sheet.
  ctx.strokeStyle = "rgba(255,205,140,0.35)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 10, y + 86); ctx.lineTo(x + w - 10, y + 86); ctx.stroke();
  ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#ffd9a0";
  ctx.fillText(`SKIP LADDER ${m.skipIndex + 1}/4`, x + 10, y + 102);
  let lx = x + 10;
  SKIPS.forEach((s, i) => {
    const label = `${i + 1} ${s.name.split(" ").slice(-1)[0]}`;
    ctx.font = "900 13px system-ui, sans-serif";
    const tw = ctx.measureText(label).width + 14;
    if (i === m.skipIndex) {
      ctx.fillStyle = "rgba(217,164,22,0.9)";
      ctx.beginPath(); ctx.roundRect(lx - 4, y + 104, tw, 16, 5); ctx.fill();
      ctx.fillStyle = "#2a1a10";
    } else ctx.fillStyle = i < m.skipIndex ? "#aef0c0" : "rgba(255,246,230,0.55)";
    ctx.fillText(label, lx, y + 117);
    lx += tw + 8;
  });
}
export function drawTitle(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#fff3da"; ctx.font = "900 48px Georgia, serif";
  ctx.fillText("BURIED", 22, 116);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd9a0"; ctx.font = "italic 700 16px Georgia, serif";
  ctx.fillText("lying two behind the guard", 24, 138);
  ctx.restore();
}
export function drawLying(ctx, lying, subline) {
  if (!lying.team) return;
  const colour = lying.team === "red" ? "#ff5a44" : "#ffd94d";
  plate(ctx, 22, 150, 256, 98);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(lying.team === "red" ? "YOU ARE" : "THEY ARE", 38, 176);
  ctx.fillStyle = colour; ctx.font = "900 56px system-ui, sans-serif";
  ctx.fillText(`LYING ${lying.count}`, 36, 228);
  if (subline) { ctx.fillStyle = "#fff6e6"; ctx.font = "700 13px system-ui, sans-serif"; ctx.fillText(subline, 38, 244); }
}
export function drawPricedOptions(ctx, lines) {
  plate(ctx, 22, 548, 452, 72);
  ctx.font = "900 18px system-ui, sans-serif";
  lines.forEach((ln, i) => {
    ctx.fillStyle = i === 0 ? "#aef0c0" : "#ffb59d";
    ctx.fillText(ln, 38, 578 + i * 27);
  });
}
// Priced 5 shot calls: name, expected lying gain, one-line price. Real values
// from priceCalls() — the same numbers the AI and the headline use.
export function drawCallBar(ctx, m, selected, prices) {
  const x = 486, y = 548, cw = 103;
  CALLS.forEach((call, i) => {
    const cx = x + i * cw;
    plate(ctx, cx, y, cw - 6, 72, call === selected ? "rgba(120,52,18,0.94)" : "rgba(26,18,10,0.82)");
    ctx.fillStyle = call === selected ? "#ffe9a8" : "#e8dcc8";
    ctx.font = "900 14.5px system-ui, sans-serif"; ctx.fillText(`${i + 1} ${call}`, cx + 8, y + 23);
    ctx.fillStyle = "#aef0c0"; ctx.font = "900 16px system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(`+${prices[call].gain}`, cx + cw - 15, y + 23); ctx.textAlign = "left";
    ctx.font = "600 11px system-ui, sans-serif"; ctx.fillStyle = "#f4e8d2";
    wrap(ctx, prices[call].line, cx + 9, y + 42, cw - 22, 13);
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
// AI skip plan + confidence chip — the rival's read, in-world beside the house.
export function drawAiChip(ctx, m, aiPlan) {
  if (!aiPlan) return;
  const x = 560, y = 198, w = 414;
  plate(ctx, x, y, w, 54, "rgba(40,30,8,0.9)");
  ctx.fillStyle = "#ffd94d"; ctx.font = "900 16px system-ui, sans-serif";
  ctx.fillText(`AI SKIP ${m.skip.name} · ${aiPlan.call} · ${aiPlan.confidence}%`, x + 14, y + 23);
  ctx.fillStyle = "#fff6e6"; ctx.font = "600 13.5px system-ui, sans-serif";
  ctx.fillText(aiPlan.plan, x + 14, y + 43);
}
// Big sweeping readout + stamina bar while brushes are working.
export function drawSweepReadout(ctx, sweep) {
  const x = 316, y = 466, w = 372;
  plate(ctx, x, y, w, 70, "rgba(10,40,54,0.9)");
  ctx.fillStyle = "#35e0ff"; ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText(`SWEEPING +${sweep.bought.toFixed(1)}m`, x + 16, y + 38);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "800 12px system-ui, sans-serif";
  ctx.fillText(`BRUSH STAMINA ${Math.round(sweep.stamina)}%`, x + 16, y + 60);
  const bx = x + 168, bw = w - 184;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.roundRect(bx, y + 50, bw, 11, 5); ctx.fill();
  ctx.fillStyle = sweep.stamina > 30 ? "#aef0c0" : "#ff5a44";
  ctx.beginPath(); ctx.roundRect(bx, y + 50, bw * Math.max(0, sweep.stamina) / 100, 11, 5); ctx.fill();
}
export function drawWeightGauge(ctx, speed, band, restLabel, sweep = null) {
  const x = 22, y = 424, w = 272, h = sweep ? 116 : 96;
  plate(ctx, x, y, w, h);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "900 14px system-ui, sans-serif";
  ctx.fillText(`CALLED WEIGHT · ${band}`, x + 14, y + 23);
  const min = speedForStopX(17), max = speedForStopX(35);
  const gx = x + 14, gw = w - 28, gy = y + 42;
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, "#7fd4c1"); grad.addColorStop(0.55, "#ffd94d"); grad.addColorStop(1, "#ff5a44");
  ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(gx, gy, gw, 13, 6); ctx.fill();
  for (const b of WEIGHT_BANDS) {
    const bx = gx + gw * (speedForStopX(b.stopX) - min) / (max - min);
    ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(bx, gy - 3, 2, 19);
    ctx.font = "800 10px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
    if (b.name !== "HACK") ctx.fillText(b.name, bx - 13, gy + 29 + (WEIGHT_BANDS.indexOf(b) % 2) * 12);
  }
  const mx = gx + gw * Math.min(1, Math.max(0, (speed - min) / (max - min)));
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.moveTo(mx, gy - 7); ctx.lineTo(mx - 8, gy - 18); ctx.lineTo(mx + 8, gy - 18); ctx.closePath(); ctx.fill();
  ctx.font = "700 12.5px system-ui, sans-serif"; ctx.fillStyle = "#fff6e6";
  ctx.fillText(restLabel, x + 14, y + 92);
  if (sweep) {
    ctx.font = "800 11.5px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
    ctx.fillText(`SWEEP STAMINA ${Math.round(sweep.stamina)}%`, x + 14, y + 110);
    const bx = x + 150, bw = w - 164;
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath(); ctx.roundRect(bx, y + 101, bw, 10, 5); ctx.fill();
    ctx.fillStyle = sweep.stamina > 30 ? "#aef0c0" : "#ff5a44";
    ctx.beginPath(); ctx.roundRect(bx, y + 101, bw * Math.max(0, sweep.stamina) / 100, 10, 5); ctx.fill();
  }
}
export function drawBanner(ctx, text, sub = "", bx = 262, by = 252, bw = 500) {
  plate(ctx, bx, by, bw, sub ? 96 : 72, "rgba(30,16,8,0.9)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9a8"; ctx.font = "900 42px Georgia, serif";
  ctx.fillText(text, bx + bw / 2, by + 52);
  if (sub) { ctx.fillStyle = "#fff6e6"; ctx.font = "700 16px system-ui, sans-serif"; ctx.fillText(sub, bx + bw / 2, by + 80); }
  ctx.textAlign = "left";
}
export function drawFooter(ctx, text) {
  ctx.fillStyle = "rgba(20,12,6,0.78)"; ctx.fillRect(0, 621, 1024, 19);
  ctx.fillStyle = "#f4e0bc"; ctx.font = "700 12.5px system-ui, sans-serif";
  ctx.fillText(text, 14, 635);
}
