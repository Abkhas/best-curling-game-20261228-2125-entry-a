// HUD in broadcast bands, OFF the sheet: header strip, sub-band (title /
// LYING count / ends grid / AI skip), priced decision line, call cards +
// weight gauge along the bottom. The ice itself stays clean — only the
// fat brush trail, stones, sweepers and one sweeping readout sit on it.
// Every number is a live system, readable at 384 wide.
import { CALLS, SKIPS, stonesLeft } from "./match-state.js";
import { WEIGHT_BANDS, speedForStopX, iceReadout } from "./weight-call.js";
function plate(ctx, x, y, w, h, fill = "rgba(26,18,10,0.88)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,140,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
}
export function drawBroadcastStrip(ctx, m) {
  ctx.fillStyle = "rgba(20,12,6,0.94)"; ctx.fillRect(0, 0, 1024, 56);
  ctx.fillStyle = "#c23b2e"; ctx.fillRect(0, 56, 1024, 3);
  const hammer = m.hammer === "red" ? "HAMMER YOU" : `HAMMER ${m.skip.name.split(" ")[0]}`;
  ctx.fillStyle = "#fff3da"; ctx.font = "900 26px system-ui, sans-serif";
  ctx.fillText(`END ${m.end}/${m.endsTotal}${m.extraEnd ? " EXTRA" : ""} · ${hammer} · YOU ${m.score.red}–${m.score.yellow} ${m.skip.name}`, 18, 38);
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
  ctx.fillStyle = "#ffe9c4";
  let iceSize = 11;
  ctx.font = `700 ${iceSize}px system-ui, sans-serif`;
  while (ctx.measureText(`hog→tee · ${ice.sheet.name}`).width > 100 && iceSize > 8) {
    iceSize -= 0.5; ctx.font = `700 ${iceSize}px system-ui, sans-serif`;
  }
  ctx.fillText(`hog→tee · ${ice.sheet.name}`, 922, 47);
}
// Sub-band: title + scale counts | giant LYING | ends grid | AI skip read.
export function drawSubBand(ctx, m, lying, subline, aiPlan) {
  ctx.fillStyle = "rgba(24,14,7,0.92)"; ctx.fillRect(0, 59, 1024, 54);
  ctx.fillStyle = "#fff3da"; ctx.font = "900 40px Georgia, serif";
  ctx.fillText("BURIED", 18, 93);
  ctx.fillStyle = "#c23b2e"; ctx.fillRect(20, 99, 148, 3);
  ctx.fillStyle = "#ffd9a0"; ctx.font = "800 11px system-ui, sans-serif";
  ctx.fillText("8 ENDS · 5 CALLS · 4 SKIPS · 4 ICE SHEETS", 20, 111);
  if (lying && lying.team) {
    const colour = lying.team === "red" ? "#ff5a44" : "#ffd94d";
    ctx.fillStyle = "#ffe9c4"; ctx.font = "800 11px system-ui, sans-serif";
    ctx.fillText(lying.team === "red" ? "YOU ARE" : "THEY ARE", 252, 76);
    ctx.fillStyle = colour; ctx.font = "900 44px system-ui, sans-serif";
    const label = `LYING ${lying.count}`;
    ctx.fillText(label, 248, 110);
    const labelW = ctx.measureText(label).width;
    if (subline) {
      ctx.fillStyle = "#fff6e6"; ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText(subline, 262 + labelW, 110);
    }
  }
  const gx = 560, cw = 24;
  ctx.font = "800 11px system-ui, sans-serif"; ctx.fillStyle = "#ffd9a0";
  ctx.fillText("END", gx, 76);
  for (let e = 1; e <= 8; e++) ctx.fillText(String(e), gx + 8 + e * cw, 76);
  ctx.fillText("TOT", gx + 6 + 9 * cw, 76);
  [["red", "YOU", "#ff6a55"], ["yellow", m.skip.name.split(" ")[0].slice(0, 4), "#ffd94d"]].forEach(([team, label, colour], ri) => {
    const ry = 92 + ri * 17;
    ctx.fillStyle = colour; ctx.font = "900 12px system-ui, sans-serif";
    ctx.fillText(label, gx, ry);
    ctx.font = "700 14px system-ui, sans-serif"; ctx.fillStyle = "#fff6e6";
    for (let e = 1; e <= 8; e++) {
      const g = m.endsGrid[e - 1];
      ctx.fillText(g ? String(g[team]) : (e === m.end ? "·" : ""), gx + 8 + e * cw, ry);
    }
    ctx.font = "900 16px system-ui, sans-serif"; ctx.fillStyle = colour;
    ctx.fillText(String(m.score[team]), gx + 10 + 9 * cw, ry);
  });
  if (aiPlan) {
    const ax = 814;
    ctx.fillStyle = "#ffd94d"; ctx.font = "900 14.5px system-ui, sans-serif";
    ctx.fillText(aiPlan.header || `AI SKIP BRAIN · ${aiPlan.call} ${aiPlan.confidence}%`, ax, 78);
    ctx.fillStyle = "#fff6e6"; ctx.font = "800 13px system-ui, sans-serif";
    wrap(ctx, aiPlan.plan.replace(/^read: /, ""), ax, 94, 198, 14, 2);
  }
}
// Priced decision line: the gain and the loss, side by side, above the cards.
export function drawPricedOptions(ctx, lines) {
  ctx.fillStyle = "rgba(20,12,6,0.92)"; ctx.fillRect(0, 496, 1024, 38);
  ctx.font = "900 19px system-ui, sans-serif";
  lines.forEach((ln, i) => {
    ctx.fillStyle = i === 0 ? "#aef0c0" : "#ffb59d";
    ctx.fillText(ln, 18 + i * 512, 521);
  });
}
export function drawCallBar(ctx, m, selected, prices) {
  const x = 18, y = 540, cw = 152;
  CALLS.forEach((call, i) => {
    const cx = x + i * cw;
    plate(ctx, cx, y, cw - 6, 66, call === selected ? "rgba(120,52,18,0.94)" : "rgba(26,18,10,0.86)");
    ctx.fillStyle = call === selected ? "#ffe9a8" : "#e8dcc8";
    ctx.font = "900 17px system-ui, sans-serif"; ctx.fillText(`${i + 1} ${call}`, cx + 9, y + 24);
    ctx.fillStyle = "#aef0c0"; ctx.font = "900 21px system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(`+${prices[call].gain}`, cx + cw - 16, y + 24); ctx.textAlign = "left";
    ctx.font = "600 11.5px system-ui, sans-serif"; ctx.fillStyle = "#f4e8d2";
    wrap(ctx, prices[call].line, cx + 10, y + 43, cw - 24, 14);
  });
}
function wrap(ctx, text, x, y, maxW, lh, maxLines = 99) {
  const words = text.split(" "); let line = "", yy = y, lines = 1;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      if (lines >= maxLines) { ctx.fillText(line.trim().replace(/[,;:]?$/, "") + "…", x, yy); return; }
      ctx.fillText(line.trim(), x, yy); yy += lh; lines++; line = "";
    }
    line += w + " ";
  }
  if (line.trim()) ctx.fillText(line.trim(), x, yy);
}
// Physics chips along the sheet's bottom edge: measured curl, ice speed,
// live stone speed / distance — the simulation numbers, on-sheet.
export function drawPhysicsChips(ctx, chips) {
  let x = 18;
  ctx.font = "900 15.5px system-ui, sans-serif";
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 24;
    ctx.fillStyle = "rgba(10,40,54,0.88)";
    ctx.beginPath(); ctx.roundRect(x, 460, w, 30, 15); ctx.fill();
    ctx.strokeStyle = "rgba(53,224,255,0.7)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#bdf3ff"; ctx.fillText(chip, x + 12, 481);
    x += w + 10;
  }
}
// Big sweeping readout + stamina, lower-left ice where nothing else sits.
export function drawSweepReadout(ctx, sweep) {
  const x = 18, y = 398, w = 352;
  plate(ctx, x, y, w, 60, "rgba(10,40,54,0.9)");
  ctx.fillStyle = "#35e0ff"; ctx.font = "900 36px system-ui, sans-serif";
  ctx.fillText(`SWEEPING +${sweep.bought.toFixed(1)}m`, x + 16, y + 36);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "800 12px system-ui, sans-serif";
  const steerMark = sweep.steer < 0 ? "◀ STEER A/D" : sweep.steer > 0 ? "STEER A/D ▶" : "STEER ◀ A/D ▶";
  ctx.fillText(`BRUSH ${Math.round(sweep.stamina)}% · ${steerMark}`, x + 16, y + 54);
  const bx = x + 196, bw = w - 212;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.roundRect(bx, y + 44, bw, 11, 5); ctx.fill();
  ctx.fillStyle = sweep.stamina > 30 ? "#aef0c0" : "#ff5a44";
  ctx.beginPath(); ctx.roundRect(bx, y + 44, bw * Math.max(0, sweep.stamina) / 100, 11, 5); ctx.fill();
}
export function drawWeightGauge(ctx, speed, band, restLabel) {
  const x = 786, y = 540, w = 220, h = 66;
  plate(ctx, x, y, w, h);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "900 13px system-ui, sans-serif";
  ctx.fillText(`WEIGHT ${band}`, x + 12, y + 17);
  const min = speedForStopX(17), max = speedForStopX(35);
  const gx = x + 12, gw = w - 24, gy = y + 36;
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, "#7fd4c1"); grad.addColorStop(0.55, "#ffd94d"); grad.addColorStop(1, "#ff5a44");
  ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(gx, gy, gw, 12, 6); ctx.fill();
  for (const b of WEIGHT_BANDS) {
    const bx = gx + gw * (speedForStopX(b.stopX) - min) / (max - min);
    ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(bx, gy - 3, 2, 18);
    ctx.font = "800 9.5px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c4";
    if (b.name !== "HACK") ctx.fillText(b.name, bx - 12, gy + 24);
  }
  const mx = gx + gw * Math.min(1, Math.max(0, (speed - min) / (max - min)));
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.moveTo(mx, gy - 6); ctx.lineTo(mx - 8, gy - 17); ctx.lineTo(mx + 8, gy - 17); ctx.closePath(); ctx.fill();
  ctx.font = "700 10.5px system-ui, sans-serif"; ctx.fillStyle = "#aef0c0";
  ctx.textAlign = "right"; ctx.fillText(restLabel, x + w - 12, y + 17); ctx.textAlign = "left";
}
export function drawBanner(ctx, text, sub = "", bx = 262, by = 252, bw = 500) {
  plate(ctx, bx, by, bw, sub ? 112 : 84, "rgba(30,16,8,0.94)");
  ctx.textAlign = "center";
  // Auto-fit: long match-result headlines shrink to the plate, never clip.
  let size = 58;
  ctx.font = `900 ${size}px Georgia, serif`;
  while (ctx.measureText(text).width > bw - 36 && size > 30) {
    size -= 2; ctx.font = `900 ${size}px Georgia, serif`;
  }
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText(text, bx + bw / 2, by + 62);
  if (sub) {
    let subSize = 18;
    ctx.font = `800 ${subSize}px system-ui, sans-serif`;
    while (ctx.measureText(sub).width > bw - 28 && subSize > 12) {
      subSize -= 1; ctx.font = `800 ${subSize}px system-ui, sans-serif`;
    }
    ctx.fillStyle = "#fff6e6"; ctx.fillText(sub, bx + bw / 2, by + 94);
  }
  ctx.textAlign = "left";
}
export function drawFooter(ctx, text) {
  ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(0, 614, 1024, 26);
  ctx.fillStyle = "#f4e0bc"; ctx.font = "700 12.5px system-ui, sans-serif";
  ctx.fillText(text, 14, 631);
}
export function ladderLine(m, ladder = null) {
  const beaten = ladder ? ladder.beaten : [];
  const parts = SKIPS.map((s, i) => {
    const name = s.name.split(" ").slice(-1)[0];
    const mark = beaten.includes(i) ? "✓"
      : i === m.skipIndex ? "◀"
      : beaten.includes(i - 1) ? "◀ NEXT "
      : i > m.skipIndex ? "LOCKED " : "";
    const star = ladder && ladder.stars[i] ? "★" : "";
    return `${mark}${name}${star}`;
  });
  const next = SKIPS[m.skipIndex + 1];
  const tail = !next ? " — champion's sheet"
    : beaten.includes(m.skipIndex) ? ` — ${next.name.split(" ").slice(-1)[0]} unlocked next`
    : ` — beat ${m.skip.name.split(" ").slice(-1)[0]} to unlock ${next.name.split(" ").slice(-1)[0]}`;
  return `BONSPIEL LADDER ${parts.join(" · ")}${tail}`;
}
